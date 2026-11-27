import { useParams } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { Spinner } from "@/components/ui/spinner";
import { useMe } from "@/features/auth/api/auth-queries";
import { useEventDetail } from "@/features/events/api/event-queries";
import { EventHeader } from "@/features/events/components/event-header";
import { EventInfo } from "@/features/events/components/event-info";
import { ScheduleChangedBanner } from "@/features/events/components/schedule-changed-banner";
import { ReviewSection } from "@/features/feedbacks/components/review-section";
import { RegistrationPanel } from "@/features/registrations/components/registration-panel";

/**
 * P-03 イベント詳細。events・registrations・feedbacks の部品を組み合わせるだけのページ
 * (feature 同士は import できないため、組み立ては app/ で行う)。
 * 403 は P-10、404(存在しない・削除済み)は P-11 の表示になる。
 */
export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const { user } = useMe();
  const { data: event, error, isPending, refetch } = useEventDetail(eventId);

  if (isPending) return <Spinner />;
  if (error) {
    return (
      <ApiErrorView
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ScheduleChangedBanner
        scheduleChangedAt={event.scheduleChangedAt}
        myStatus={event.myStatus}
      />
      <EventHeader event={event} />
      <EventInfo event={event} />
      <RegistrationPanel event={event} />
      <ReviewSection
        eventId={event.id}
        isAdmin={user?.role === "ADMIN"}
        canPostFeedback={event.permissions.canPostFeedback}
        canEditFeedback={event.permissions.canEditFeedback}
      />
    </div>
  );
}
