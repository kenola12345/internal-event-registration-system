import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateFeedbackInput, UpdateFeedbackInput } from "@template/shared";

import {
  createFeedback,
  fetchEventForFeedback,
  fetchFeedbacks,
  setFeedbackVisibility,
  updateFeedback,
} from "./feedbacks.api";

export const feedbackKeys = {
  all: (eventId: string) => ["feedbacks", eventId] as const,
  list: (eventId: string, page: number) => ["feedbacks", eventId, "list", { page }] as const,
};

/** 1 ページの件数 */
export const FEEDBACK_PAGE_SIZE = 10;

/** F1。ページごとにキャッシュする。ページ切替中は前のページを表示し続ける */
export function useFeedbacks(eventId: string, page: number) {
  return useQuery({
    queryKey: feedbackKeys.list(eventId, page),
    queryFn: () => fetchFeedbacks(eventId, page, FEEDBACK_PAGE_SIZE),
    placeholderData: (previous) => previous,
  });
}

/** E2。events feature と同じキー(配列リテラル)を使うので、無効化はどちらの側からも効く */
export function useEventPermissions(eventId: string) {
  return useQuery({
    queryKey: ["events", "detail", eventId],
    queryFn: () => fetchEventForFeedback(eventId),
  });
}

/** 投稿・編集・非公開化のあとに一覧と詳細(平均評価・権限)を取り直す共通処理 */
function useInvalidateAfterFeedbackChange(eventId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: feedbackKeys.all(eventId) }),
      queryClient.invalidateQueries({ queryKey: ["events", "detail", eventId] }),
      queryClient.invalidateQueries({ queryKey: ["me"] }),
    ]);
}

export function useCreateFeedback(eventId: string) {
  const invalidate = useInvalidateAfterFeedbackChange(eventId);
  return useMutation({
    mutationFn: (input: CreateFeedbackInput) => createFeedback(eventId, input),
    onSuccess: invalidate,
  });
}

export function useUpdateFeedback(eventId: string) {
  const invalidate = useInvalidateAfterFeedbackChange(eventId);
  return useMutation({
    mutationFn: (input: UpdateFeedbackInput) => updateFeedback(eventId, input),
    onSuccess: invalidate,
  });
}

export function useSetFeedbackVisibility(eventId: string) {
  const invalidate = useInvalidateAfterFeedbackChange(eventId);
  return useMutation({
    mutationFn: ({ feedbackId, isHidden }: { feedbackId: string; isHidden: boolean }) =>
      setFeedbackVisibility(feedbackId, isHidden),
    onSuccess: invalidate,
  });
}
