import { type CreateEventInput } from "@template/shared";
import { useState } from "react";
import { useNavigate } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { Spinner } from "@/components/ui/spinner";
import { useCategories } from "@/features/categories/api/category-queries";
import { useCreateEvent } from "@/features/events/api/event-queries";
import { EventForm } from "@/features/events/components/event-form";
import { ApiError } from "@/lib/api-client";
import { detailsToFieldErrors, type FieldErrors } from "@/lib/form-errors";

/** P-04 イベント作成。作成後は P-03 へ */
export function EventNewPage() {
  const categories = useCategories();
  const createEvent = useCreateEvent();
  const navigate = useNavigate();
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function handleSubmit(input: CreateEventInput) {
    setServerErrors({});
    setFormError(null);
    createEvent.mutate(input, {
      onSuccess: (event) => {
        void navigate(`/events/${event.id}`);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.details) {
          setServerErrors(detailsToFieldErrors(error.details));
        }
        setFormError(error instanceof ApiError ? error.message : "作成に失敗しました");
      },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">イベント作成</h2>
      {categories.isPending ? (
        <Spinner />
      ) : categories.isError ? (
        <ApiErrorView
          error={categories.error}
          onRetry={() => {
            void categories.refetch();
          }}
        />
      ) : (
        <EventForm
          categories={categories.data.filter((category) => category.isActive)}
          submitLabel="作成する"
          pending={createEvent.isPending}
          serverErrors={serverErrors}
          formError={formError}
          onSubmit={handleSubmit}
          onCancel={() => {
            void navigate("/events");
          }}
        />
      )}
    </div>
  );
}
