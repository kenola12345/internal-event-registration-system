import type { AttendanceStatus, Category, MyEvents, MyStats } from "@template/shared";

import { defaultDb } from "../repositories/db.js";
import { findEventIdsWithFeedbackBy } from "../repositories/feedback.repository.js";
import {
  findOrganizedPast,
  findOrganizingUpcoming,
  findParticipationHistory,
  findRegisteredUpcoming,
  findStatsRegistrations,
  findWaitlistedUpcoming,
} from "../repositories/me.repository.js";
import { toCategory, toEventSummaries } from "./event-view.service.js";
import type { Actor } from "./policies/event-policy.js";

// マイページ(M1・M2)のサービス。対象は常にログインユーザー本人で、論理削除済みイベントは全区分から除外する。

/** 主催済みイベントの最大件数(マニフェスト M1) */
const ORGANIZED_PAST_LIMIT = 20;
/** 参加履歴の最大件数(マニフェスト M1) */
const HISTORY_LIMIT = 50;

/** M1 マイイベント: 主催予定・主催済み・参加予定・キャンセル待ち・参加履歴を返す */
export async function getMyEvents(actor: Actor): Promise<MyEvents> {
  const now = new Date();

  const [organizingRows, organizedPastRows, registeredRows, waitlistedRows, historyRows] =
    await Promise.all([
      findOrganizingUpcoming(defaultDb, actor.id, now),
      findOrganizedPast(defaultDb, actor.id, now, ORGANIZED_PAST_LIMIT),
      findRegisteredUpcoming(defaultDb, actor.id, now),
      findWaitlistedUpcoming(defaultDb, actor.id, now),
      findParticipationHistory(defaultDb, actor.id, now, HISTORY_LIMIT),
    ]);

  const historyEventIds = historyRows.map((registration) => registration.eventId);
  const [organizing, organizedPast, registered, waitlisted, historySummaries, feedbacks] =
    await Promise.all([
      toEventSummaries(actor, organizingRows),
      toEventSummaries(actor, organizedPastRows),
      toEventSummaries(actor, registeredRows),
      // 待機順位は toEventSummaries が myStatus.rank に入れる(マニフェスト 3-6)
      toEventSummaries(actor, waitlistedRows),
      toEventSummaries(
        actor,
        historyRows.map((registration) => registration.event),
      ),
      findEventIdsWithFeedbackBy(defaultDb, actor.id, historyEventIds),
    ]);

  // 非公開にされたレビューも本人の投稿なので hasFeedback に含める(編集リンクの表示判定に使うため)
  const feedbackEventIds = new Set(feedbacks);
  const history = historySummaries.map((summary, index) => ({
    ...summary,
    attendance: historyRows[index]?.attendance ?? "UNMARKED",
    hasFeedback: feedbackEventIds.has(summary.id),
  }));

  return { organizing, organizedPast, registered, waitlisted, history };
}

/** M2 統計: 累計参加数・出席状態別件数・出席率・カテゴリ別参加傾向を返す */
export async function getMyStats(actor: Actor): Promise<MyStats> {
  // 母集団は開催開始済み・未削除イベントの自分の参加確定行(マニフェスト 3-5)。
  // 主催者は参加登録を持たないので、主催イベントは自然に含まれない
  const rows = await findStatsRegistrations(defaultDb, actor.id, new Date());

  const counts: Record<AttendanceStatus, number> = { PRESENT: 0, ABSENT: 0, UNMARKED: 0 };
  const byCategoryId = new Map<string, { category: Category; count: number }>();
  for (const row of rows) {
    counts[row.attendance] += 1;
    // 累計参加数・カテゴリ別は欠席を数えない(PRESENT + UNMARKED。マニフェスト 3-5)
    if (row.attendance === "ABSENT") continue;
    const category = row.event.category;
    const entry = byCategoryId.get(category.id) ?? { category: toCategory(category), count: 0 };
    entry.count += 1;
    byCategoryId.set(category.id, entry);
  }

  // 出席率は未マークを分母から除外し、分母 0 なら null(マニフェスト 3-5)
  const denominator = counts.PRESENT + counts.ABSENT;
  const byCategory = [...byCategoryId.values()].sort(
    (a, b) => b.count - a.count || a.category.sortOrder - b.category.sortOrder,
  );

  return {
    participationCount: counts.PRESENT + counts.UNMARKED,
    presentCount: counts.PRESENT,
    absentCount: counts.ABSENT,
    unmarkedCount: counts.UNMARKED,
    attendanceRate: denominator === 0 ? null : counts.PRESENT / denominator,
    byCategory,
  };
}
