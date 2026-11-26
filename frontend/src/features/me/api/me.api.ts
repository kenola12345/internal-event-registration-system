import type { MyEvents, MyStats } from "@template/shared";

import { apiFetch } from "@/lib/api-client";

/** M1 自分に関係するイベント(主催・参加・キャンセル待ち・履歴) */
export const fetchMyEvents = (): Promise<MyEvents> => apiFetch<MyEvents>("/me/events");

/** M2 自分の参加統計 */
export const fetchMyStats = (): Promise<MyStats> => apiFetch<MyStats>("/me/stats");
