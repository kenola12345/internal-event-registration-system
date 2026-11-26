import type { Category, EventDetail, EventPermissions, EventSummary, User } from "@template/shared";

/** テスト用のダミー ID(CUID 形式: "c" + 英小文字・数字 24 文字) */
export const id = (suffix: string): string => `c${suffix.padEnd(24, "0")}`;

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: id("user"),
    email: "bob@example.com",
    name: "Bob",
    role: "MEMBER",
    createdAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return { id: id("category"), name: "勉強会", sortOrder: 0, isActive: true, ...overrides };
}

export function makeEventSummary(overrides: Partial<EventSummary> = {}): EventSummary {
  return {
    id: id("event"),
    title: "社内勉強会",
    startsAt: "2026-12-01T01:00:00.000Z",
    endsAt: "2026-12-01T03:00:00.000Z",
    location: "会議室 A",
    capacity: 10,
    category: makeCategory(),
    tags: ["typescript"],
    organizer: { id: id("organizer"), name: "Alice" },
    registeredCount: 3,
    remainingSeats: 7,
    waitlistCount: 0,
    myStatus: { kind: "NONE" },
    ...overrides,
  };
}

const NO_PERMISSIONS: EventPermissions = {
  canEdit: false,
  canManageAttendance: false,
  canMarkAttendance: false,
  canRegister: false,
  canJoinWaitlist: false,
  canCancel: false,
  canLeaveWaitlist: false,
  canPostFeedback: false,
  canEditFeedback: false,
};

/** `permissions` は一部だけ上書きできる(既定はすべて false) */
export function makeEventDetail(
  overrides: Partial<Omit<EventDetail, "permissions">> & {
    permissions?: Partial<EventPermissions>;
  } = {},
): EventDetail {
  const { permissions, ...rest } = overrides;
  return {
    ...makeEventSummary(),
    description: "イベントの説明です。",
    registrationDeadline: null,
    cancelDeadline: null,
    scheduleChangedAt: null,
    participants: [],
    rating: { average: null, count: 0 },
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...rest,
    permissions: { ...NO_PERMISSIONS, ...permissions },
  };
}
