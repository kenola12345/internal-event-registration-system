import type { Registration as RegistrationRow } from "@prisma/client";
import type { AttendanceStatus } from "@template/shared";

import type { Db } from "./db.js";

// registrations テーブルのクエリ。

export type { RegistrationRow };

const userSelect = { select: { id: true, name: true } } as const;

export function findRegistrationId(db: Db, eventId: string, userId: string) {
  return db.registration.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { id: true },
  });
}

export function findAttendanceOf(db: Db, eventId: string, userId: string) {
  return db.registration.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { attendance: true },
  });
}

/** 別イベントの登録 ID を指定された場合に見つからないよう、eventId でも絞る */
export function findRegistrationInEvent(db: Db, registrationId: string, eventId: string) {
  return db.registration.findFirst({
    where: { id: registrationId, eventId },
    select: { id: true, userId: true },
  });
}

export function countRegistrations(db: Db, eventId: string): Promise<number> {
  return db.registration.count({ where: { eventId } });
}

/** 閲覧者が参加確定しているイベント ID(指定した ID の範囲内) */
export async function findRegisteredEventIds(
  db: Db,
  userId: string,
  eventIds: string[],
): Promise<string[]> {
  const rows = await db.registration.findMany({
    where: { userId, eventId: { in: eventIds } },
    select: { eventId: true },
  });
  return rows.map((row) => row.eventId);
}

export function insertRegistration(db: Db, eventId: string, userId: string) {
  return db.registration.create({ data: { eventId, userId }, select: { id: true } });
}

/** キャンセルは参加履歴ではないため物理削除する */
export async function deleteRegistration(db: Db, id: string): Promise<void> {
  await db.registration.delete({ where: { id } });
}

/** 登録順(同時刻は id で安定させる) */
export function listRegistrationsWithUser(db: Db, eventId: string) {
  return db.registration.findMany({
    where: { eventId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: { user: userSelect },
  });
}

export function updateAttendance(
  db: Db,
  id: string,
  data: {
    attendance: AttendanceStatus;
    attendanceMarkedAt: Date | null;
    attendanceMarkedById: string | null;
  },
) {
  return db.registration.update({
    where: { id },
    data,
    select: { id: true, attendance: true, attendanceMarkedAt: true },
  });
}
