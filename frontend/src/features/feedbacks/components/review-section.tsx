import type { Feedback } from "@template/shared";
import { useState } from "react";
import { Link } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";

import {
  FEEDBACK_PAGE_SIZE,
  useFeedbacks,
  useSetFeedbackVisibility,
} from "../api/feedback-queries";
import { ReviewItem } from "./review-item";
import { StarRating } from "./star-rating";

type ReviewSectionProps = {
  eventId: string;
  /** ADMIN のとき非公開化トグルと匿名投稿の補足を出す(判定は呼び出し側 = P-03 が行う) */
  isAdmin: boolean;
  /** E2 の permissions.canPostFeedback / canEditFeedback。どちらかが true のときだけ P-07 への導線を出す */
  canPostFeedback: boolean;
  canEditFeedback: boolean;
};

/** P-03 のレビュー部品。平均評価・件数・一覧・ページングを自分で取得して表示する */
export function ReviewSection({
  eventId,
  isAdmin,
  canPostFeedback,
  canEditFeedback,
}: ReviewSectionProps) {
  const [page, setPage] = useState(1);
  const feedbacks = useFeedbacks(eventId, page);
  const setVisibility = useSetFeedbackVisibility(eventId);
  const toast = useToast();

  function handleToggle(feedback: Feedback) {
    setVisibility.mutate(
      { feedbackId: feedback.id, isHidden: !feedback.isHidden },
      {
        onSuccess: () => {
          toast.show(
            "success",
            feedback.isHidden ? "レビューを再公開しました" : "レビューを非公開にしました",
          );
        },
        onError: (err) => {
          toast.show("error", err instanceof ApiError ? err.message : "更新に失敗しました");
        },
      },
    );
  }

  return (
    <section aria-labelledby="review-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="review-heading" className="text-lg font-semibold">
          レビュー
        </h3>
        {(canPostFeedback || canEditFeedback) && (
          <Link to={`/events/${eventId}/feedback`} className="text-sm text-brand-600 underline">
            {canEditFeedback ? "フィードバックを編集する" : "フィードバックを書く"}
          </Link>
        )}
      </div>

      {feedbacks.isPending ? (
        <Spinner />
      ) : feedbacks.isError ? (
        <ApiErrorView
          error={feedbacks.error}
          onRetry={() => {
            void feedbacks.refetch();
          }}
        />
      ) : (
        <>
          <div className="flex items-center gap-3">
            {feedbacks.data.rating.average === null ? (
              <p className="text-sm text-muted">まだ評価はありません</p>
            ) : (
              <>
                <StarRating value={Math.round(feedbacks.data.rating.average)} />
                <p className="text-sm">
                  <span className="text-xl font-semibold">
                    {feedbacks.data.rating.average.toFixed(1)}
                  </span>
                  <span className="ml-2 text-muted">({feedbacks.data.rating.count} 件)</span>
                </p>
              </>
            )}
          </div>

          {feedbacks.data.items.length === 0 ? (
            <EmptyState title="レビューはまだありません" />
          ) : (
            <ul className="flex flex-col gap-3">
              {feedbacks.data.items.map((feedback) => (
                <ReviewItem
                  key={feedback.id}
                  feedback={feedback}
                  isAdmin={isAdmin}
                  isToggling={setVisibility.isPending}
                  onToggleVisibility={handleToggle}
                />
              ))}
            </ul>
          )}

          <Pagination
            page={page}
            limit={FEEDBACK_PAGE_SIZE}
            total={feedbacks.data.total}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}
