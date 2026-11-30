import type { Prisma } from "@prisma/client";

import type { Db } from "./db.js";
import { eventSummaryInclude } from "./event.repository.js";

// マイページ用のクエリ。対象は常にログインユーザー本人で、論理削除済みイベントは全区分から除外する。

const byStartAsc = [
  { startsAt: "asc" },
  { id: "asc" },
] satisfies Prisma.EventOrderByWithRelationInput[];
const byStartDesc = [
  { startsAt: "desc" },
  { id: "asc" },
] satisfies Prisma.EventOrderByWithRelationInput[];

/** 主催予定(開催前) */
export function findOrganizingUpcoming(db: Db, userId: string, now: Date) {
  return db.event.findMany({
    where: { deletedAt: null, startsAt: { gte: now }, organizerId: userId },
    include: eventSummaryInclude,
    orderBy: byStartAsc,
  });
}

/** 主催済み(開催開始後) */
export function findOrganizedPast(db: Db, userId: string, now: Date, take: number) {
  return db.event.findMany({
    where: { deletedAt: null, startsAt: { lt: now }, organizerId: userId },
    include: eventSummaryInclude,
    orderBy: byStartDesc,
    take,
  });
}

/** 参加予定(開催前に参加確定) */
export function findRegisteredUpcoming(db: Db, userId: string, now: Date) {
  return db.event.findMany({
    where: { deletedAt: null, startsAt: { gte: now }, registrations: { some: { userId } } },
    include: eventSummaryInclude,
    orderBy: byStartAsc,
  });
}

/** キャンセル待ち(開催前) */
export function findWaitlistedUpcoming(db: Db, userId: string, now: Date) {
  return db.event.findMany({
    where: { deletedAt: null, startsAt: { gte: now }, waitlistEntries: { some: { userId } } },
    include: eventSummaryInclude,
    orderBy: byStartAsc,
  });
}

/** 参加履歴(開催開始後の参加確定行) */
export function findParticipationHistory(db: Db, userId: string, now: Date, take: number) {
  return db.registration.findMany({
    where: { userId, event: { deletedAt: null, startsAt: { lt: now } } },
    include: { event: { include: eventSummaryInclude } },
    orderBy: [{ event: { startsAt: "desc" } }, { id: "asc" }],
    take,
  });
}

/** 統計の母集団: 開催開始済み・未削除イベントの自分の参加確定行 */
export function findStatsRegistrations(db: Db, userId: string, now: Date) {
  return db.registration.findMany({
    where: { userId, event: { deletedAt: null, startsAt: { lte: now } } },
    select: { attendance: true, event: { select: { category: true } } },
  });
}
