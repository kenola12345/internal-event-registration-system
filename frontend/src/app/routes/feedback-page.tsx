import { useEffect } from "react";
import { Navigate, useNavigate, useParams } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { NotFoundView } from "@/components/page-status";
import { Spinner } from "@/components/ui/spinner";
import { useEventPermissions, useFeedbacks } from "@/features/feedbacks/api/feedback-queries";
import { FeedbackForm } from "@/features/feedbacks/components/feedback-form";
import { useToast } from "@/hooks/use-toast";

/** P-07 フィードバック投稿・編集。権限は E2 の permissions で決まる(出席済みかどうかなどはサーバーが判定済み) */
export function FeedbackPage() {
  const { eventId } = useParams();
  if (!eventId) return <NotFoundView />;
  return <FeedbackPageBody eventId={eventId} />;
}

function FeedbackPageBody({ eventId }: { eventId: string }) {
  const event = useEventPermissions(eventId);
  // myFeedback はページに依存しないので 1 ページ目で足りる
  const feedbacks = useFeedbacks(eventId, 1);
  const navigate = useNavigate();
  const toast = useToast();

  const permissions = event.data?.permissions;
  const canUse = permissions ? permissions.canPostFeedback || permissions.canEditFeedback : true;

  // 権限がなければ P-03 へ戻し、理由をトーストで伝える
  useEffect(() => {
    if (!canUse) {
      toast.show(
        "warning",
        "このイベントにはフィードバックを投稿できません(出席済みの参加者のみ投稿できます)",
      );
    }
  }, [canUse, toast]);

  if (event.isPending || feedbacks.isPending) return <Spinner />;
  if (event.isError) {
    return (
      <ApiErrorView
        error={event.error}
        onRetry={() => {
          void event.refetch();
        }}
      />
    );
  }
  if (feedbacks.isError) {
    return (
      <ApiErrorView
        error={feedbacks.error}
        onRetry={() => {
          void feedbacks.refetch();
        }}
      />
    );
  }
  if (!canUse) return <Navigate to={`/events/${eventId}`} replace />;

  const existing = feedbacks.data.myFeedback;
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h2 className="text-xl font-semibold">
        {existing ? "フィードバックを編集" : "フィードバックを投稿"}
      </h2>
      <p className="text-sm text-muted">{event.data.title}</p>
      <FeedbackForm
        key={existing?.id ?? "new"}
        eventId={eventId}
        existing={existing}
        onDone={(mode) => {
          toast.show(
            "success",
            mode === "created" ? "フィードバックを投稿しました" : "フィードバックを更新しました",
          );
          void navigate(`/events/${eventId}`);
        }}
      />
    </div>
  );
}
