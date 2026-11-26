import type {
  AttendanceResult,
  EventRegistrations,
  JoinWaitlistResult,
  MarkAttendanceInput,
  RegisterResult,
} from "@template/shared";

import { apiFetch, jsonBody } from "@/lib/api-client";

const eventPath = (eventId: string) => `/events/${eventId}`;

/** R1 参加登録。レスポンスの event(EventDetail)で詳細キャッシュを置き換える */
export const registerForEvent = (eventId: string): Promise<RegisterResult> =>
  apiFetch<RegisterResult>(`${eventPath(eventId)}/registration`, { method: "POST" });

/** R2 本人のキャンセル(204) */
export async function cancelRegistration(eventId: string): Promise<void> {
  await apiFetch<undefined>(`${eventPath(eventId)}/registration`, { method: "DELETE" });
}

/** R3 参加者・出席・待機の一覧(主催者・ADMIN のみ) */
export const fetchEventRegistrations = (eventId: string): Promise<EventRegistrations> =>
  apiFetch<EventRegistrations>(`${eventPath(eventId)}/registrations`);

/** R4 強制キャンセル(ADMIN のみ。期限を無視する。204) */
export async function forceCancelRegistration(
  eventId: string,
  registrationId: string,
): Promise<void> {
  await apiFetch<undefined>(`${eventPath(eventId)}/registrations/${registrationId}`, {
    method: "DELETE",
  });
}

/** R5 出席マーク */
export const markAttendance = (
  eventId: string,
  registrationId: string,
  input: MarkAttendanceInput,
): Promise<AttendanceResult> =>
  apiFetch<AttendanceResult>(`${eventPath(eventId)}/registrations/${registrationId}/attendance`, {
    method: "PUT",
    ...jsonBody(input),
  });

/** W1 キャンセル待ち登録 */
export const joinWaitlist = (eventId: string): Promise<JoinWaitlistResult> =>
  apiFetch<JoinWaitlistResult>(`${eventPath(eventId)}/waitlist`, { method: "POST" });

/** W2 待機解除(204) */
export async function leaveWaitlist(eventId: string): Promise<void> {
  await apiFetch<undefined>(`${eventPath(eventId)}/waitlist`, { method: "DELETE" });
}
