import { createFeedbackSchema, type Feedback } from "@template/shared";
import { type SubmitEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ErrorMessage } from "@/components/ui/error-message";
import { TextArea } from "@/components/ui/text-area";
import { ApiError } from "@/lib/api-client";
import { detailsToFieldErrors, type FieldErrors, zodToFieldErrors } from "@/lib/form-errors";

import { useCreateFeedback, useUpdateFeedback } from "../api/feedback-queries";
import { StarRatingInput } from "./star-rating";

const COMMENT_MAX = 200;

type FeedbackFormProps = {
  eventId: string;
  /** 投稿済みなら編集モード(F3)、なければ新規投稿(F2) */
  existing: Feedback | null;
  /** 投稿・編集に成功したとき(P-03 へ戻すのは呼び出し側) */
  onDone: (mode: "created" | "updated") => void;
};

/** P-07 のフォーム。共有の Zod スキーマで検証し、サーバーの details は各欄に写す */
export function FeedbackForm({ eventId, existing, onDone }: FeedbackFormProps) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [isAnonymous, setIsAnonymous] = useState(existing?.isAnonymous ?? false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const create = useCreateFeedback(eventId);
  const update = useUpdateFeedback(eventId);
  const isEdit = existing !== null;
  const isPending = create.isPending || update.isPending;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createFeedbackSchema.safeParse({ rating, comment, isAnonymous });
    if (!parsed.success) {
      setFieldErrors(zodToFieldErrors(parsed.error));
      return;
    }
    setFieldErrors({});
    setFormError(null);

    const callbacks = {
      onSuccess: () => {
        onDone(isEdit ? "updated" : "created");
      },
      onError: (err: Error) => {
        if (err instanceof ApiError) {
          setFieldErrors(detailsToFieldErrors(err.details));
          setFormError(err.message);
        } else {
          setFormError("送信に失敗しました");
        }
      },
    };
    // 編集は全項目を送る(F3 は部分更新だが、フォームは常に 3 項目を持つため)
    if (isEdit) update.mutate(parsed.data, callbacks);
    else create.mutate(parsed.data, callbacks);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {existing?.isHidden && (
        <p role="status" className="rounded-lg bg-warning-soft p-3 text-sm text-warning">
          この投稿は非公開になっています。他の人には表示されません。
        </p>
      )}
      <StarRatingInput value={rating} onChange={setRating} error={fieldErrors.rating} />
      <div className="flex flex-col gap-1">
        <TextArea
          id="feedback-comment"
          label="コメント"
          rows={5}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
          }}
          error={fieldErrors.comment}
        />
        <p className="text-right text-xs text-muted" aria-live="polite">
          残り {COMMENT_MAX - comment.length} 文字
        </p>
      </div>
      <Checkbox
        id="feedback-anonymous"
        label="匿名で投稿する"
        checked={isAnonymous}
        onChange={(e) => {
          setIsAnonymous(e.target.checked);
        }}
        error={fieldErrors.isAnonymous}
      />
      {formError && <ErrorMessage message={formError} />}
      <Button type="submit" disabled={isPending} className="self-start">
        {isEdit ? "更新する" : "投稿する"}
      </Button>
    </form>
  );
}
