import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EventDetail, MarkAttendanceInput } from "@template/shared";

import { useToast } from "@/hooks/use-toast";
import { ApiError, apiFetch } from "@/lib/api-client";

import {
  cancelRegistration,
  fetchEventRegistrations,
  forceCancelRegistration,
  joinWaitlist,
  leaveWaitlist,
  markAttendance,
  registerForEvent,
} from "./registrations.api";

export const registrationKeys = {
  all: ["registrations"] as const,
  list: (eventId: string) => ["registrations", "list", eventId] as const,
};

// events feature の詳細キーと同じ配列リテラル(feature 間 import 禁止のため文字列で揃える)
const eventDetailKey = (eventId: string) => ["events", "detail", eventId] as const;

/** R3 参加者・出席・待機の一覧。P-06 で使う */
export function useEventRegistrations(eventId: string) {
  return useQuery({
    queryKey: registrationKeys.list(eventId),
    queryFn: () => fetchEventRegistrations(eventId),
  });
}

/** P-06 の見出し用に、イベント名だけ取るための E2。events feature と同じキーでキャッシュを共有する */
export function useEventTitle(eventId: string) {
  return useQuery({
    queryKey: eventDetailKey(eventId),
    queryFn: () => apiFetch<EventDetail>(`/events/${eventId}`),
  });
}

/** 参加系の変更後に、一覧カードの空き数・マイページが古いまま残らないよう揃えて無効化する */
function useInvalidateRelated() {
  const queryClient = useQueryClient();
  return (eventId: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["events", "list"] }),
      queryClient.invalidateQueries({ queryKey: ["me"] }),
      queryClient.invalidateQueries({ queryKey: registrationKeys.list(eventId) }),
    ]);
}

/**
 * 409 / 404 は「画面を開いた後に状態が変わった」合図。メッセージを出して詳細を再取得し、
 * ボタンを現在の状態に合わせる。それ以外のエラーはトーストだけ出す。
 */
function useHandleMutationError(eventId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return (error: unknown) => {
    const message = error instanceof ApiError ? error.message : "操作に失敗しました";
    toast.show("error", message);
    if (error instanceof ApiError && (error.isConflict || error.isNotFound)) {
      void queryClient.invalidateQueries({ queryKey: eventDetailKey(eventId) });
    }
  };
}

/** R1 参加登録。空き判定はサーバーが行うため楽観的更新はせず、レスポンスの event で置き換える */
export function useRegister(eventId: string) {
  const queryClient = useQueryClient();
  const invalidateRelated = useInvalidateRelated();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: () => registerForEvent(eventId),
    onSuccess: ({ event }) => {
      queryClient.setQueryData(eventDetailKey(eventId), event);
      return invalidateRelated(eventId);
    },
    onError,
  });
}

/** W1 キャンセル待ち登録。順位はレスポンスの event.myStatus.rank に入っている */
export function useJoinWaitlist(eventId: string) {
  const queryClient = useQueryClient();
  const invalidateRelated = useInvalidateRelated();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: () => joinWaitlist(eventId),
    onSuccess: ({ event }) => {
      queryClient.setQueryData(eventDetailKey(eventId), event);
      return invalidateRelated(eventId);
    },
    onError,
  });
}

/** R2 本人のキャンセル(204)。繰り上げで残り席が変わるため詳細を再取得する */
export function useCancelRegistration(eventId: string) {
  const queryClient = useQueryClient();
  const invalidateRelated = useInvalidateRelated();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: () => cancelRegistration(eventId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: eventDetailKey(eventId) }),
        invalidateRelated(eventId),
      ]),
    onError,
  });
}

/** W2 待機解除(204) */
export function useLeaveWaitlist(eventId: string) {
  const queryClient = useQueryClient();
  const invalidateRelated = useInvalidateRelated();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: () => leaveWaitlist(eventId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: eventDetailKey(eventId) }),
        invalidateRelated(eventId),
      ]),
    onError,
  });
}

/** R4 強制キャンセル(ADMIN)。繰り上げが起きうるので一覧と詳細の両方を更新する */
export function useForceCancel(eventId: string) {
  const queryClient = useQueryClient();
  const invalidateRelated = useInvalidateRelated();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: (registrationId: string) => forceCancelRegistration(eventId, registrationId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: eventDetailKey(eventId) }),
        invalidateRelated(eventId),
      ]),
    onError,
  });
}

/** R5 出席マーク。集計はサーバーの値を正とするため、成功後に一覧を再取得する */
export function useMarkAttendance(eventId: string) {
  const queryClient = useQueryClient();
  const onError = useHandleMutationError(eventId);
  return useMutation({
    mutationFn: ({ registrationId, status }: { registrationId: string } & MarkAttendanceInput) =>
      markAttendance(eventId, registrationId, { status }),
    onSuccess: () => {
      // マイページの出席率にも影響する
      void queryClient.invalidateQueries({ queryKey: ["me"] });
      return queryClient.invalidateQueries({ queryKey: registrationKeys.list(eventId) });
    },
    onError,
  });
}
