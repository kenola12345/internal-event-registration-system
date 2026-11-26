import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UpdateEventInput } from "@template/shared";

import { useDebouncedValue } from "../hooks/use-debounced-value";
import {
  createEvent,
  deleteEvent,
  type EventFilters,
  fetchEvent,
  fetchEvents,
  updateEvent,
} from "./events.api";
import { fetchTagSuggestions } from "./tags.api";

/**
 * キーファクトリ。他 feature(registrations など)は feature を跨げないため、
 * `["events","detail",id]` / `["events","list"]` をリテラルで使う。ここを変えるときは合わせて直す
 */
export const eventKeys = {
  all: ["events"] as const,
  lists: () => ["events", "list"] as const,
  list: (filters: EventFilters) => ["events", "list", filters] as const,
  details: () => ["events", "detail"] as const,
  detail: (eventId: string) => ["events", "detail", eventId] as const,
};

/** マイページ(参加中・主催など)のキャッシュ。events の変更で古くならないよう一緒に無効化する */
const ME_KEY = ["me"] as const;

/** E1。条件はクエリキーに含める。ページ送りの間は前のページを表示し続けて画面のちらつきを防ぐ */
export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: eventKeys.list(filters),
    queryFn: () => fetchEvents(filters),
    placeholderData: keepPreviousData,
  });
}

/** E2 */
export function useEventDetail(eventId: string) {
  return useQuery({
    queryKey: eventKeys.detail(eventId),
    queryFn: () => fetchEvent(eventId),
  });
}

/** E3。作成後の遷移はページ側で行う */
export function useCreateEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    onSuccess: async (event) => {
      queryClient.setQueryData(eventKeys.detail(event.id), event);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ME_KEY }),
      ]);
    },
  });
}

/** E4。レスポンスの event で詳細を置き換え、一覧とマイページは再取得させる */
export function useUpdateEvent(eventId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateEventInput) => updateEvent(eventId, input),
    onSuccess: async (result) => {
      queryClient.setQueryData(eventKeys.detail(eventId), result.event);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ME_KEY }),
      ]);
    },
  });
}

/** E5。削除済みの詳細は再取得すると 404 になるため、キャッシュから外す */
export function useDeleteEvent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteEvent,
    onSuccess: async (_data, eventId) => {
      queryClient.removeQueries({ queryKey: eventKeys.detail(eventId) });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: eventKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ME_KEY }),
      ]);
    },
  });
}

/** T1。入力 300ms のデバウンス後に取得する。空入力では取得しない */
export function useTagSuggestions(q: string, limit = 10) {
  const debounced = useDebouncedValue(q.trim(), 300);
  return useQuery({
    queryKey: ["tags", "suggestions", debounced, limit],
    queryFn: () => fetchTagSuggestions(debounced, limit),
    enabled: debounced !== "",
    placeholderData: keepPreviousData,
  });
}
