import type { PromotionTrigger } from "@prisma/client";

import type { Db } from "./db.js";

// waitlist_entries / waitlist_promotions テーブルのクエリ。

export type { PromotionTrigger };

const userSelect = { select: { id: true, name: true } } as const;

export function findWaitlistEntryId(db: Db, eventId: string, userId: string) {
  return db.waitlistEntry.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
}

/** 閲覧者の待機行(指定したイベント ID の範囲内) */
export function findWaitlistEntriesOf(db: Db, userId: string, eventIds: string[]) {
  return db.waitlistEntry.findMany({
    where: { userId, eventId: { in: eventIds } },
    select: { eventId: true, position: true },
  });
}

/** 自分より前(position が小さい)の待機者数。position は振り直さないので順位はこれ + 1 */
export function countWaitlistAhead(db: Db, eventId: string, position: number): Promise<number> {
  return db.waitlistEntry.count({ where: { eventId, position: { lt: position } } });
}

export function countWaitlist(db: Db, eventId: string): Promise<number> {
  return db.waitlistEntry.count({ where: { eventId } });
}

/** 待機者を position の小さい順に最大 take 人 */
export function findWaitlistHead(db: Db, eventId: string, take: number) {
  return db.waitlistEntry.findMany({
    where: { eventId },
    orderBy: { position: "asc" },
    take,
  });
}

export function listWaitlistWithUser(db: Db, eventId: string) {
  return db.waitlistEntry.findMany({
    where: { eventId },
    orderBy: { position: "asc" },
    include: { user: userSelect },
  });
}

export async function findMaxPosition(db: Db, eventId: string): Promise<number> {
  const max = await db.waitlistEntry.aggregate({ where: { eventId }, _max: { position: true } });
  return max._max.position ?? 0;
}

export function insertWaitlistEntry(db: Db, eventId: string, userId: string, position: number) {
  return db.waitlistEntry.create({ data: { eventId, userId, position }, select: { id: true } });
}

export async function deleteWaitlistEntry(db: Db, id: string): Promise<void> {
  await db.waitlistEntry.delete({ where: { id } });
}

/** 繰り上げ履歴(追記のみ) */
export async function insertPromotion(
  db: Db,
  data: {
    eventId: string;
    promotedUserId: string;
    vacatedByUserId: string | null;
    trigger: PromotionTrigger;
    waitlistPosition: number;
  },
): Promise<void> {
  await db.waitlistPromotion.create({ data });
}
