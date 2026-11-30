import type { Prisma } from "@prisma/client";

import type { Db } from "./db.js";

// feedbacks テーブルのクエリ。

export const feedbackInclude = {
  user: { select: { id: true, name: true } },
} satisfies Prisma.FeedbackInclude;

export type FeedbackRow = Prisma.FeedbackGetPayload<{ include: typeof feedbackInclude }>;

/** 平均・件数は非公開分を除いて集計する(マニフェスト 3-7) */
export async function aggregateVisibleRatings(
  db: Db,
  eventId: string,
): Promise<{ average: number | null; count: number }> {
  const result = await db.feedback.aggregate({
    where: { eventId, isHidden: false },
    _avg: { rating: true },
    _count: { _all: true },
  });
  return { average: result._avg.rating, count: result._count._all };
}

export function findFeedbackIdOf(db: Db, eventId: string, userId: string) {
  return db.feedback.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
}

export function findFeedbackOf(db: Db, eventId: string, userId: string) {
  return db.feedback.findUnique({
    where: { eventId_userId: { eventId, userId } },
    include: feedbackInclude,
  });
}

/** includeHidden が false なら公開分のみ */
export async function listFeedbackPage(
  db: Db,
  args: { eventId: string; includeHidden: boolean; skip: number; take: number },
): Promise<{ total: number; rows: FeedbackRow[] }> {
  const where: Prisma.FeedbackWhereInput = args.includeHidden
    ? { eventId: args.eventId }
    : { eventId: args.eventId, isHidden: false };
  const [total, rows] = await Promise.all([
    db.feedback.count({ where }),
    db.feedback.findMany({
      where,
      include: feedbackInclude,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: args.skip,
      take: args.take,
    }),
  ]);
  return { total, rows };
}

export function insertFeedback(
  db: Db,
  data: {
    eventId: string;
    userId: string;
    rating: number;
    comment: string;
    isAnonymous: boolean;
  },
): Promise<FeedbackRow> {
  return db.feedback.create({ data, include: feedbackInclude });
}

/** 非公開状態は含めない: admin の判断を投稿者が解除できないようにするため(マニフェスト 3-7) */
export function updateFeedbackContent(
  db: Db,
  id: string,
  data: { rating?: number; comment?: string; isAnonymous?: boolean },
): Promise<FeedbackRow> {
  return db.feedback.update({ where: { id }, data, include: feedbackInclude });
}

/** 削除済みイベントのレビューは対象外 */
export function findFeedbackIdOnActiveEvent(db: Db, id: string) {
  return db.feedback.findFirst({
    where: { id, event: { deletedAt: null } },
    select: { id: true },
  });
}

export function setFeedbackHidden(
  db: Db,
  id: string,
  hidden: { by: string } | null,
): Promise<FeedbackRow> {
  return db.feedback.update({
    where: { id },
    data: hidden
      ? { isHidden: true, hiddenAt: new Date(), hiddenById: hidden.by }
      : { isHidden: false, hiddenAt: null, hiddenById: null },
    include: feedbackInclude,
  });
}

/** 本人の投稿(非公開化されたものを含む)があるイベント ID */
export async function findEventIdsWithFeedbackBy(
  db: Db,
  userId: string,
  eventIds: string[],
): Promise<string[]> {
  const rows = await db.feedback.findMany({
    where: { userId, eventId: { in: eventIds } },
    select: { eventId: true },
  });
  return rows.map((row) => row.eventId);
}
