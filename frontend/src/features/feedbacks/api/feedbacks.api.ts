import type {
  CreateFeedbackInput,
  EventDetail,
  Feedback,
  FeedbackList,
  UpdateFeedbackInput,
} from "@template/shared";

import { apiFetch, jsonBody } from "@/lib/api-client";

/** F1 レビュー一覧・平均評価・自分の投稿 */
export const fetchFeedbacks = (
  eventId: string,
  page: number,
  limit: number,
): Promise<FeedbackList> =>
  apiFetch<FeedbackList>(
    `/events/${eventId}/feedbacks?page=${String(page)}&limit=${String(limit)}`,
  );

/** F2 投稿 */
export const createFeedback = (eventId: string, input: CreateFeedbackInput): Promise<Feedback> =>
  apiFetch<Feedback>(`/events/${eventId}/feedback`, { method: "POST", ...jsonBody(input) });

/** F3 自分の投稿の編集 */
export const updateFeedback = (eventId: string, input: UpdateFeedbackInput): Promise<Feedback> =>
  apiFetch<Feedback>(`/events/${eventId}/feedback`, { method: "PATCH", ...jsonBody(input) });

/** F4 非公開化・再公開(ADMIN) */
export const setFeedbackVisibility = (feedbackId: string, isHidden: boolean): Promise<Feedback> =>
  apiFetch<Feedback>(`/feedbacks/${feedbackId}/visibility`, {
    method: "PATCH",
    ...jsonBody({ isHidden }),
  });

/** E2 イベント詳細。P-07 が権限(permissions)を知るためだけに使う(events feature は import できない) */
export const fetchEventForFeedback = (eventId: string): Promise<EventDetail> =>
  apiFetch<EventDetail>(`/events/${eventId}`);
