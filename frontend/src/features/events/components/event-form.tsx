import type { Category, CreateEventInput } from "@template/shared";
import { type SubmitEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FormField } from "@/components/ui/form-field";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/text-area";
import type { FieldErrors } from "@/lib/form-errors";

import {
  EMPTY_EVENT_FORM_VALUES,
  type EventFormValues,
  validateEventForm,
} from "../utils/event-form-values";
import { TagInput } from "./tag-input";

type EventFormProps = {
  /** 編集時の初期値(JST)。省略すると作成フォーム */
  initialValues?: EventFormValues;
  /** 選択肢。編集中のイベントが無効化済みカテゴリのときは、その現在値も含めて渡す */
  categories: Category[];
  /** 開催開始後の編集。日時・定員・締切・期限を読み取り専用にする(EVENT_ALREADY_STARTED を事前に防ぐ) */
  scheduleLocked?: boolean;
  submitLabel: string;
  pending: boolean;
  /** サーバーの `details` を欄ごとにしたもの */
  serverErrors?: FieldErrors;
  /** 409 など、欄に紐付かないサーバーのメッセージ */
  formError?: string | null;
  onSubmit: (input: CreateEventInput) => void;
  onCancel: () => void;
};

/** P-04 / P-05 共通のイベントフォーム。共有 Zod スキーマで検証し、日時は JST 入力 → UTC 送信 */
export function EventForm({
  initialValues = EMPTY_EVENT_FORM_VALUES,
  categories,
  scheduleLocked = false,
  submitLabel,
  pending,
  serverErrors = {},
  formError = null,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const [values, setValues] = useState<EventFormValues>(initialValues);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});

  function set<K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  // 入力を直した欄は、クライアントの指摘を先に出し、なければサーバーの指摘を出す
  const errorOf = (field: string) => clientErrors[field] ?? serverErrors[field];
  const tagsError =
    errorOf("tags") ??
    Object.entries(serverErrors).find(([field]) => field.startsWith("tags."))?.[1];

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateEventForm(values, { initial: initialValues });
    if (!result.ok) {
      setClientErrors(result.errors);
      return;
    }
    setClientErrors({});
    onSubmit(result.input);
  }

  const lockedHint = scheduleLocked ? (
    <p className="text-sm text-muted">
      開催が始まっているため、日時・定員・登録締切・キャンセル期限は変更できません。
    </p>
  ) : null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <FormField
        id="event-title"
        label="タイトル"
        value={values.title}
        maxLength={100}
        onChange={(e) => {
          set("title", e.target.value);
        }}
        error={errorOf("title")}
      />
      <TextArea
        id="event-description"
        label="説明"
        rows={6}
        value={values.description}
        maxLength={2000}
        onChange={(e) => {
          set("description", e.target.value);
        }}
        error={errorOf("description")}
      />
      <FormField
        id="event-location"
        label="場所(任意)"
        value={values.location}
        maxLength={100}
        onChange={(e) => {
          set("location", e.target.value);
        }}
        error={errorOf("location")}
      />
      <Select
        id="event-category"
        label="カテゴリ"
        placeholder="選択してください"
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
        value={values.categoryId}
        onChange={(e) => {
          set("categoryId", e.target.value);
        }}
        error={errorOf("categoryId")}
      />
      <TagInput
        id="event-tags"
        label="タグ(任意・10 個まで)"
        max={10}
        value={values.tags}
        onChange={(tags) => {
          set("tags", tags);
        }}
        error={tagsError}
      />
      {lockedHint}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="event-starts-at"
          type="datetime-local"
          label="開始日時(JST)"
          value={values.startsAt}
          disabled={scheduleLocked}
          onChange={(e) => {
            set("startsAt", e.target.value);
          }}
          error={errorOf("startsAt")}
        />
        <FormField
          id="event-ends-at"
          type="datetime-local"
          label="終了日時(JST)"
          value={values.endsAt}
          disabled={scheduleLocked}
          onChange={(e) => {
            set("endsAt", e.target.value);
          }}
          error={errorOf("endsAt")}
        />
        <FormField
          id="event-capacity"
          type="number"
          inputMode="numeric"
          min={1}
          max={1000}
          label="定員"
          value={values.capacity}
          disabled={scheduleLocked}
          onChange={(e) => {
            set("capacity", e.target.value);
          }}
          error={errorOf("capacity")}
        />
        <div className="hidden sm:block" />
        <FormField
          id="event-registration-deadline"
          type="datetime-local"
          label="登録締切(JST・空欄なら開催開始まで)"
          value={values.registrationDeadline}
          disabled={scheduleLocked}
          onChange={(e) => {
            set("registrationDeadline", e.target.value);
          }}
          error={errorOf("registrationDeadline")}
        />
        <FormField
          id="event-cancel-deadline"
          type="datetime-local"
          label="キャンセル期限(JST・空欄なら開催開始まで)"
          value={values.cancelDeadline}
          disabled={scheduleLocked}
          onChange={(e) => {
            set("cancelDeadline", e.target.value);
          }}
          error={errorOf("cancelDeadline")}
        />
      </div>
      {formError && <ErrorMessage message={formError} />}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          キャンセル
        </Button>
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
