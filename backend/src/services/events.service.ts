import {
  type CreateEventInput,
  type EventDetail,
  type EventSummary,
  type EventUpdateWarning,
  type FieldError,
  type ListEventsQuery,
  type Paginated,
  scheduleIssues,
  type UpdateEventInput,
  type UpdateEventResult,
} from "@template/shared";

import { AppError } from "../errors/AppError.js";
import { logger } from "../lib/logger.js";
import { findCategoryById } from "../repositories/category.repository.js";
import { type Db, defaultDb, runInTransaction } from "../repositories/db.js";
import {
  type EventRow,
  insertEvent,
  lockEvent,
  markEventDeleted,
  searchEvents,
  updateEventById,
} from "../repositories/event.repository.js";
import { countRegistrations } from "../repositories/registration.repository.js";
import {
  ensureTagIds,
  findTagNamesOfEvent,
  replaceEventTags,
} from "../repositories/tag.repository.js";
import { countWaitlist } from "../repositories/waitlist.repository.js";
import { getEventDetail, toEventSummaries } from "./event-view.service.js";
import { type Actor, assertCanManageEvent } from "./policies/event-policy.js";
import { logPromotions, promoteWaiters, type Promotion } from "./waitlist-promotion.service.js";

// イベントの一覧・詳細・作成・編集・論理削除(E1〜E5)。

/** 入力不正を 1 つの VALIDATION_ERROR にまとめて投げる(details が空なら何もしない) */
function throwIfIssues(details: FieldError[]): void {
  if (details.length > 0) {
    throw new AppError("VALIDATION_ERROR", "入力内容に誤りがあります", details);
  }
}

/** カテゴリが存在し有効か。無効化カテゴリは新規の紐付け先に選べない(マニフェスト 3-2・3-4) */
async function categoryIssue(db: Db, categoryId: string): Promise<FieldError | null> {
  const category = await findCategoryById(db, categoryId);
  if (category?.isActive) return null;
  return { field: "categoryId", message: "選択したカテゴリは使用できません" };
}

/** E1 イベント一覧(検索・絞り込み・ソート・ページング)を閲覧者から見た形で返す */
export async function listEvents(
  actor: Actor,
  query: ListEventsQuery,
): Promise<Paginated<EventSummary>> {
  const { page, limit } = query;
  const { total, rows } = await searchEvents(defaultDb, query);

  return { items: await toEventSummaries(actor, rows), total, page, limit };
}

/** E2 イベント詳細。無い・論理削除済みは NOT_FOUND */
export async function getEvent(actor: Actor, eventId: string): Promise<EventDetail> {
  return getEventDetail(actor, eventId);
}

/** E3 イベント作成。ログインユーザーを主催者にする */
export async function createEvent(actor: Actor, input: CreateEventInput): Promise<EventDetail> {
  // 「現在より未来」はクライアントの時計ではなくサーバー時刻で判定する(マニフェスト E3)
  const now = new Date();
  const startsAt = new Date(input.startsAt);
  const registrationDeadline = input.registrationDeadline
    ? new Date(input.registrationDeadline)
    : null;

  const details: FieldError[] = [];
  if (startsAt <= now) {
    details.push({ field: "startsAt", message: "開始日時は現在より後にしてください" });
  }
  if (registrationDeadline && registrationDeadline <= now) {
    details.push({ field: "registrationDeadline", message: "登録締切は現在より後にしてください" });
  }
  const issue = await categoryIssue(defaultDb, input.categoryId);
  if (issue) details.push(issue);
  throwIfIssues(details);

  return runInTransaction(async (tx) => {
    const tagIds = await ensureTagIds(tx, input.tags);
    const event = await insertEvent(tx, {
      title: input.title,
      description: input.description,
      location: input.location,
      startsAt,
      endsAt: new Date(input.endsAt),
      capacity: input.capacity,
      registrationDeadline,
      cancelDeadline: input.cancelDeadline ? new Date(input.cancelDeadline) : null,
      categoryId: input.categoryId,
      // 主催者はボディからは受け取らず、常にログインユーザー(マニフェスト E3)
      organizerId: actor.id,
      tagIds,
    });
    return getEventDetail(actor, event.id, tx);
  });
}

/** null 許容の日時が同じ値か(ISO 文字列と DB の Date を時刻で比べる) */
function sameTime(current: Date | null, sent: string | null): boolean {
  if (current === null || sent === null) return current === sent;
  return current.getTime() === new Date(sent).getTime();
}

/**
 * 送信された項目のうち、現在値と異なるものだけを返す。
 * 同じ値の送信は「変更」とみなさない(マニフェスト E4)ので、開催後の 409 や警告の判定に使う。
 */
function pickChanges(event: EventRow, currentTags: string[], input: UpdateEventInput) {
  const differs = (key: keyof UpdateEventInput, same: boolean) => input[key] !== undefined && !same;
  const sortedTags = (tags: string[]) => [...tags].sort().join("\n");
  return {
    title: differs("title", input.title === event.title),
    description: differs("description", input.description === event.description),
    location: differs("location", input.location === event.location),
    startsAt: differs("startsAt", sameTime(event.startsAt, input.startsAt ?? null)),
    endsAt: differs("endsAt", sameTime(event.endsAt, input.endsAt ?? null)),
    capacity: differs("capacity", input.capacity === event.capacity),
    registrationDeadline: differs(
      "registrationDeadline",
      sameTime(event.registrationDeadline, input.registrationDeadline ?? null),
    ),
    cancelDeadline: differs(
      "cancelDeadline",
      sameTime(event.cancelDeadline, input.cancelDeadline ?? null),
    ),
    categoryId: differs("categoryId", input.categoryId === event.categoryId),
    tags: differs("tags", sortedTags(input.tags ?? []) === sortedTags(currentTags)),
  };
}

/** コミット後に出す日時変更ログの内容 */
type ScheduleChangeLog = {
  eventId: string;
  oldStartsAt: string;
  oldEndsAt: string;
  newStartsAt: string;
  newEndsAt: string;
  participantCount: number;
};

/** E4 イベント編集。定員増加時の繰り上げと、参加者ありの日時変更の警告を含む */
export async function updateEvent(
  actor: Actor,
  eventId: string,
  input: UpdateEventInput,
): Promise<UpdateEventResult> {
  const { result, promotions, scheduleLog } = await runInTransaction(async (tx) => {
    // 定員・参加者数の判定と繰り上げを、同じイベントへの登録・キャンセルと直列化する(マニフェスト 3-6)
    const event = await lockEvent(tx, eventId);
    assertCanManageEvent(actor, event);

    const now = new Date();
    const currentTags = await findTagNamesOfEvent(tx, eventId);
    const changed = pickChanges(event, currentTags, input);

    // 開催開始後は日時・定員・締切・期限を変えられない。タイトル等は変更可(マニフェスト 3-2)
    const scheduleOrCapacityChanged =
      changed.startsAt ||
      changed.endsAt ||
      changed.capacity ||
      changed.registrationDeadline ||
      changed.cancelDeadline;
    if (scheduleOrCapacityChanged && now >= event.startsAt) {
      throw new AppError("EVENT_ALREADY_STARTED", "開催開始後は日時・定員・締切を変更できません");
    }

    // 前後関係は既存値と送信値をマージした更新後の値で検証する(マニフェスト E4)
    const merged = {
      startsAt: changed.startsAt && input.startsAt ? new Date(input.startsAt) : event.startsAt,
      endsAt: changed.endsAt && input.endsAt ? new Date(input.endsAt) : event.endsAt,
      registrationDeadline:
        input.registrationDeadline === undefined
          ? event.registrationDeadline
          : input.registrationDeadline
            ? new Date(input.registrationDeadline)
            : null,
      cancelDeadline:
        input.cancelDeadline === undefined
          ? event.cancelDeadline
          : input.cancelDeadline
            ? new Date(input.cancelDeadline)
            : null,
    };
    const details = scheduleIssues(merged);
    if (changed.startsAt && merged.startsAt <= now) {
      details.push({ field: "startsAt", message: "開始日時は現在より後にしてください" });
    }
    if (
      changed.registrationDeadline &&
      merged.registrationDeadline &&
      merged.registrationDeadline <= now
    ) {
      details.push({
        field: "registrationDeadline",
        message: "登録締切は現在より後にしてください",
      });
    }
    // 無効化済みの現在カテゴリは、変更しなければそのまま保存できる(マニフェスト 3-2)
    if (changed.categoryId && input.categoryId) {
      const issue = await categoryIssue(tx, input.categoryId);
      if (issue) details.push(issue);
    }
    throwIfIssues(details);

    const registeredCount = await countRegistrations(tx, eventId);
    if (changed.capacity && input.capacity !== undefined && input.capacity < registeredCount) {
      throw new AppError(
        "CAPACITY_BELOW_REGISTERED",
        `定員は現在の参加確定者数(${String(registeredCount)} 人)以上にしてください`,
      );
    }

    const scheduleChanged = (changed.startsAt || changed.endsAt) && registeredCount > 0;
    const updated = await updateEventById(tx, eventId, {
      title: input.title,
      description: input.description,
      location: input.location,
      startsAt: merged.startsAt,
      endsAt: merged.endsAt,
      capacity: input.capacity,
      registrationDeadline: merged.registrationDeadline,
      cancelDeadline: merged.cancelDeadline,
      categoryId: input.categoryId,
      // 参加確定者に詳細画面で日時変更のバナーを出すため(マニフェスト 3-2)
      ...(scheduleChanged ? { scheduleChangedAt: now } : {}),
    });

    if (changed.tags && input.tags) {
      // タグは指定された集合で丸ごと置き換える(マニフェスト E4)
      const tagIds = await ensureTagIds(tx, input.tags);
      await replaceEventTags(tx, eventId, tagIds);
    }

    let promotions: Promotion[] = [];
    if (changed.capacity && updated.capacity > event.capacity) {
      // 増えた枠の分だけ繰り上げる。待機者がいるのは満席時だけなので、空き数 = 増えた枠数になる(マニフェスト 3-6)
      promotions = await promoteWaiters(tx, updated, {
        count: updated.capacity - registeredCount,
        trigger: "CAPACITY_INCREASE",
        vacatedByUserId: null,
      });
    }

    const warnings: EventUpdateWarning[] = [];
    if (scheduleChanged) {
      warnings.push({
        code: "SCHEDULE_CHANGED_WITH_PARTICIPANTS",
        participantCount: registeredCount,
      });
    }
    if (promotions.length > 0) {
      warnings.push({ code: "WAITLIST_PROMOTED", promotedCount: promotions.length });
    }

    const scheduleLog: ScheduleChangeLog | null = scheduleChanged
      ? {
          eventId,
          oldStartsAt: event.startsAt.toISOString(),
          oldEndsAt: event.endsAt.toISOString(),
          newStartsAt: updated.startsAt.toISOString(),
          newEndsAt: updated.endsAt.toISOString(),
          participantCount: registeredCount,
        }
      : null;

    const detail = await getEventDetail(actor, eventId, tx);
    return { result: { event: detail, warnings }, promotions, scheduleLog };
  });

  // 通知の代わりのログは、ロールバックされた変更を残さないようコミット後に出す(マニフェスト 3-8)
  logPromotions(promotions);
  if (scheduleLog) logger.warn("event schedule changed with participants", scheduleLog);
  return result;
}

/** E5 イベントを論理削除する。参加・待機・フィードバックの行は履歴として残す */
export async function deleteEvent(actor: Actor, eventId: string): Promise<void> {
  const counts = await runInTransaction(async (tx) => {
    // 処理中の参加登録が削除済みイベントに登録しないよう、ロックしてから削除する(マニフェスト E5)
    const event = await lockEvent(tx, eventId);
    assertCanManageEvent(actor, event);

    const registeredCount = await countRegistrations(tx, eventId);
    const waitlistCount = await countWaitlist(tx, eventId);
    await markEventDeleted(tx, eventId, new Date());
    return { registeredCount, waitlistCount };
  });

  // 参加者・待機者への通知の代わりに、コミット後に件数をログに残す(マニフェスト E5)
  if (counts.registeredCount > 0 || counts.waitlistCount > 0) {
    logger.info("event deleted with participants", { eventId, ...counts });
  }
}
