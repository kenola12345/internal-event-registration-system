import type { Event as EventRow, Prisma } from "@prisma/client";
import type { ListEventsQuery } from "@template/shared";

import { AppError } from "../errors/AppError.js";
import type { Db } from "./db.js";

// events テーブルのクエリ(関連の include を含む)。

export type { EventRow };

/** EventSummary の組み立てに必要な関連(一覧・マイページのクエリでも使う) */
export const eventSummaryInclude = {
  category: true,
  organizer: { select: { id: true, name: true } },
  tags: { include: { tag: true }, orderBy: { tag: { name: "asc" } } },
  _count: { select: { registrations: true, waitlistEntries: true } },
} satisfies Prisma.EventInclude;

export type EventSummaryRow = Prisma.EventGetPayload<{ include: typeof eventSummaryInclude }>;

const eventDetailInclude = {
  ...eventSummaryInclude,
  registrations: {
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: { user: { select: { id: true, name: true } } },
  },
} satisfies Prisma.EventInclude;

export type EventDetailRow = Prisma.EventGetPayload<{ include: typeof eventDetailInclude }>;

/**
 * イベント行を SELECT ... FOR UPDATE でロックして返す。存在しない・論理削除済みなら NOT_FOUND。
 * 参加登録・キャンセル・待機・定員変更・削除を同じイベントについて直列化し、
 * 定員超過や二重繰り上げを防ぐため(マニフェスト 3-6)。必ずトランザクションの最初に呼ぶ。
 */
export async function lockEvent(tx: Db, eventId: string): Promise<EventRow> {
  // タグ付きテンプレートなので eventId はパラメータとして渡る(SQL インジェクションにならない)
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM events WHERE id = ${eventId} AND deleted_at IS NULL FOR UPDATE`;
  if (rows.length === 0) throw new AppError("NOT_FOUND", "イベントが見つかりません");
  return tx.event.findUniqueOrThrow({ where: { id: eventId } });
}

/** 論理削除済みは見つからない扱い。権限・開催前後の判定に使う列だけ返す */
export function findActiveEvent(db: Db, eventId: string) {
  return db.event.findFirst({
    where: { id: eventId, deletedAt: null },
    select: { id: true, organizerId: true, startsAt: true, endsAt: true },
  });
}

export function findEventDetailRow(db: Db, eventId: string): Promise<EventDetailRow | null> {
  return db.event.findFirst({
    where: { id: eventId, deletedAt: null },
    include: eventDetailInclude,
  });
}

/** 論理削除済みを含めて数える(カテゴリの削除可否の判定に使う) */
export function countEventsInCategory(db: Db, categoryId: string): Promise<number> {
  return db.event.count({ where: { categoryId } });
}

/**
 * LIKE のワイルドカード(% _)とエスケープ文字(\)を文字として扱うようにする。
 * Prisma の contains はエスケープしないため、「100%」の検索が全件一致にならないよう自前で行う(マニフェスト E1)。
 */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** E1 の検索・絞り込み・ソート・ページング */
export async function searchEvents(
  db: Db,
  query: ListEventsQuery,
): Promise<{ total: number; rows: EventSummaryRow[] }> {
  const { q, categoryId, tag, sort, includePast, page, limit } = query;
  const where: Prisma.EventWhereInput = {
    // 論理削除済みはどの API からも見えない(マニフェスト 3-2)
    deletedAt: null,
    ...(includePast ? {} : { startsAt: { gte: new Date() } }),
    ...(q
      ? {
          OR: [
            { title: { contains: escapeLike(q), mode: "insensitive" } },
            { description: { contains: escapeLike(q), mode: "insensitive" } },
          ],
        }
      : {}),
    // 存在しない categoryId はエラーにせず 0 件を返す(マニフェスト E1)
    ...(categoryId ? { categoryId } : {}),
    ...(tag ? { tags: { some: { tag: { name: tag } } } } : {}),
  };
  const direction = sort.endsWith("_desc") ? "desc" : "asc";
  const sortField = sort.startsWith("createdAt") ? "createdAt" : "startsAt";

  const [total, rows] = await Promise.all([
    db.event.count({ where }),
    db.event.findMany({
      where,
      include: eventSummaryInclude,
      // 同時刻のイベントでもページをまたいで順序がぶれないよう id で固定する(マニフェスト E1)
      orderBy: [{ [sortField]: direction }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);
  return { total, rows };
}

export type EventWriteData = {
  title?: string;
  description?: string;
  location?: string | null;
  startsAt?: Date;
  endsAt?: Date;
  capacity?: number;
  registrationDeadline?: Date | null;
  cancelDeadline?: Date | null;
  categoryId?: string;
  scheduleChangedAt?: Date;
};

export function insertEvent(
  db: Db,
  data: Required<
    Pick<
      EventWriteData,
      "title" | "description" | "startsAt" | "endsAt" | "capacity" | "categoryId"
    >
  > &
    Pick<EventWriteData, "location" | "registrationDeadline" | "cancelDeadline"> & {
      organizerId: string;
      tagIds: string[];
    },
): Promise<EventRow> {
  const { tagIds, ...rest } = data;
  return db.event.create({
    data: { ...rest, tags: { create: tagIds.map((tagId) => ({ tagId })) } },
  });
}

export function updateEventById(db: Db, id: string, data: EventWriteData): Promise<EventRow> {
  return db.event.update({ where: { id }, data });
}

export async function markEventDeleted(db: Db, id: string, at: Date): Promise<void> {
  await db.event.update({ where: { id }, data: { deletedAt: at } });
}
