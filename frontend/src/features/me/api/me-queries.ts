import { useQuery } from "@tanstack/react-query";

import { fetchMyEvents, fetchMyStats } from "./me.api";

/** `all` は他の feature(参加登録・イベント編集など)が参加状況の変化時に無効化する対象 */
export const meKeys = {
  all: ["me"] as const,
  events: ["me", "events"] as const,
  stats: ["me", "stats"] as const,
};

export function useMyEvents() {
  return useQuery({ queryKey: meKeys.events, queryFn: fetchMyEvents });
}

export function useMyStats() {
  return useQuery({ queryKey: meKeys.stats, queryFn: fetchMyStats });
}
