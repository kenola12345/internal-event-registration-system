import type { CreateEventInput, EventDetail } from "@template/shared";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { ForbiddenView } from "@/components/page-status";
import { Spinner } from "@/components/ui/spinner";
import { useCategories } from "@/features/categories/api/category-queries";
import { useEventDetail, useUpdateEvent } from "@/features/events/api/event-queries";
import { EventForm } from "@/features/events/components/event-form";
import { ScheduleChangeConfirm } from "@/features/events/components/schedule-change-confirm";
import { buildEventPatch, eventToFormValues } from "@/features/events/utils/event-form-values";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";
import { detailsToFieldErrors, type FieldErrors } from "@/lib/form-errors";

/** P-05 イベント編集。権限が無ければ P-10 */
export function EventEditPage() {
  const { eventId = "" } = useParams();
  const { data: event, isPending, isError, error, refetch } = useEventDetail(eventId);

  if (isPending) return <Spinner />;
  if (isError) {
    return (
      <ApiErrorView
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  // 主催者・ADMIN 以外は URL を直接開いても編集させない(サーバーも E4 で 403 を返す)
  if (!event.permissions.canEdit) return <ForbiddenView />;
  return <EditEventContent event={event} />;
}

function EditEventContent({ event }: { event: EventDetail }) {
  // 読み込み時点の値を覚える。M-02 の判定と「変更した項目だけ送る」差分の基準にする(保存後の再取得で動かさない)
  const [loaded] = useState(event);
  const categories = useCategories();
  const updateEvent = useUpdateEvent(event.id);
  const toast = useToast();
  const navigate = useNavigate();
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingInput, setPendingInput] = useState<CreateEventInput | null>(null);

  // 開催開始後は日時・定員・締切・期限を変えられない。判定はサーバーの EVENT_ALREADY_STARTED と同じ「開始時刻を過ぎたか」
  const [started] = useState(() => new Date(loaded.startsAt) <= new Date());

  function save(input: CreateEventInput) {
    const patch = buildEventPatch(loaded, input);
    setServerErrors({});
    setFormError(null);
    if (Object.keys(patch).length === 0) {
      toast.show("warning", "変更された項目がありません");
      return;
    }
    updateEvent.mutate(patch, {
      onSuccess: ({ warnings }) => {
        setPendingInput(null);
        toast.show("success", "イベントを更新しました");
        for (const warning of warnings) {
          if (warning.code === "SCHEDULE_CHANGED_WITH_PARTICIPANTS") {
            toast.show(
              "warning",
              `開催日時を変更しました。参加者 ${String(warning.participantCount)} 名に変更バナーが表示されます`,
            );
          } else {
            toast.show(
              "warning",
              `キャンセル待ちの ${String(warning.promotedCount)} 名が参加確定に繰り上がりました`,
            );
          }
        }
        void navigate(`/events/${event.id}`);
      },
      onError: (error) => {
        setPendingInput(null);
        if (error instanceof ApiError && error.details) {
          setServerErrors(detailsToFieldErrors(error.details));
        }
        // CAPACITY_BELOW_REGISTERED などの 409 は欄に紐付かないため、フォーム上部のメッセージで出す
        setFormError(error instanceof ApiError ? error.message : "更新に失敗しました");
      },
    });
  }

  function handleSubmit(input: CreateEventInput) {
    const patch = buildEventPatch(loaded, input);
    const scheduleChanged = patch.startsAt !== undefined || patch.endsAt !== undefined;
    if (scheduleChanged && loaded.registeredCount > 0) {
      setPendingInput(input);
      return;
    }
    save(input);
  }

  if (categories.isPending) return <Spinner />;
  if (categories.isError) {
    return (
      <ApiErrorView
        error={categories.error}
        onRetry={() => {
          void categories.refetch();
        }}
      />
    );
  }

  // 無効化済みカテゴリのイベントでも、現在のカテゴリは選択肢に残して保存できるようにする
  const options = categories.data.filter((category) => category.isActive);
  if (!options.some((category) => category.id === loaded.category.id)) {
    options.unshift(loaded.category);
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">イベント編集</h2>
      <EventForm
        initialValues={eventToFormValues(loaded)}
        categories={options}
        scheduleLocked={started}
        submitLabel="保存する"
        pending={updateEvent.isPending}
        serverErrors={serverErrors}
        formError={formError}
        onSubmit={handleSubmit}
        onCancel={() => {
          void navigate(`/events/${event.id}`);
        }}
      />
      <ScheduleChangeConfirm
        open={pendingInput !== null}
        participantCount={loaded.registeredCount}
        pending={updateEvent.isPending}
        onConfirm={() => {
          if (pendingInput) save(pendingInput);
        }}
        onCancel={() => {
          setPendingInput(null);
        }}
      />
    </div>
  );
}
