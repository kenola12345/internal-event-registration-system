import type {
  CreateEventInput,
  EVENT_SORTS,
  EventDetail,
  EventSummary,
  Paginated,
  UpdateEventInput,
  UpdateEventResult,
} from "@template/shared";

import { apiFetch, jsonBody } from "@/lib/api-client";

export type EventSort = (typeof EVENT_SORTS)[number];

/** P-02 の検索条件。URL のクエリと 1 対 1 で対応する(未指定は空文字 / false) */
export type EventFilters = {
  q: string;
  categoryId: string;
  tag: string;
  sort: EventSort;
  includePast: boolean;
  page: number;
};

export const DEFAULT_EVENT_FILTERS: EventFilters = {
  q: "",
  categoryId: "",
  tag: "",
  sort: "startsAt_asc",
  includePast: false,
  page: 1,
};

/** 空の条件は送らない。サーバー側の既定値(昇順・過去を含めない)と食い違わせないため */
export function buildEventsQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.tag) params.set("tag", filters.tag);
  params.set("sort", filters.sort);
  if (filters.includePast) params.set("includePast", "true");
  params.set("page", String(filters.page));
  return params.toString();
}

/** E1 イベント一覧 */
export const fetchEvents = (filters: EventFilters): Promise<Paginated<EventSummary>> =>
  apiFetch<Paginated<EventSummary>>(`/events?${buildEventsQuery(filters)}`);

/** E2 イベント詳細 */
export const fetchEvent = (eventId: string): Promise<EventDetail> =>
  apiFetch<EventDetail>(`/events/${eventId}`);

/** E3 イベント作成 */
export const createEvent = (input: CreateEventInput): Promise<EventDetail> =>
  apiFetch<EventDetail>("/events", { method: "POST", ...jsonBody(input) });

/** E4 イベント編集(変更した項目だけを送る) */
export const updateEvent = (eventId: string, input: UpdateEventInput): Promise<UpdateEventResult> =>
  apiFetch<UpdateEventResult>(`/events/${eventId}`, { method: "PATCH", ...jsonBody(input) });

/** E5 イベント削除(論理削除。204) */
export async function deleteEvent(eventId: string): Promise<void> {
  await apiFetch<undefined>(`/events/${eventId}`, { method: "DELETE" });
}
