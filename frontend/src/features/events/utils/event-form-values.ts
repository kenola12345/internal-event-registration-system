import {
  type CreateEventInput,
  createEventSchema,
  type EventDetail,
  type UpdateEventInput,
} from "@template/shared";

import { type FieldErrors, zodToFieldErrors } from "@/lib/form-errors";
import { jstLocalToUtcIso, jstLocalToUtcIsoOrNull, utcIsoToJstLocal } from "@/utils/datetime";

/** フォームの入力値。日時は `datetime-local` の文字列(JST の壁時計)、定員は入力のままの文字列 */
export type EventFormValues = {
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  capacity: string;
  registrationDeadline: string;
  cancelDeadline: string;
  categoryId: string;
  tags: string[];
};

export const EMPTY_EVENT_FORM_VALUES: EventFormValues = {
  title: "",
  description: "",
  location: "",
  startsAt: "",
  endsAt: "",
  capacity: "",
  registrationDeadline: "",
  cancelDeadline: "",
  categoryId: "",
  tags: [],
};

/** E2 の値を編集フォームの初期値(JST)にする */
export function eventToFormValues(event: EventDetail): EventFormValues {
  return {
    title: event.title,
    description: event.description,
    location: event.location ?? "",
    startsAt: utcIsoToJstLocal(event.startsAt),
    endsAt: utcIsoToJstLocal(event.endsAt),
    capacity: String(event.capacity),
    registrationDeadline: event.registrationDeadline
      ? utcIsoToJstLocal(event.registrationDeadline)
      : "",
    cancelDeadline: event.cancelDeadline ? utcIsoToJstLocal(event.cancelDeadline) : "",
    categoryId: event.category.id,
    tags: event.tags,
  };
}

type ValidationResult = { ok: true; input: CreateEventInput } | { ok: false; errors: FieldErrors };

/**
 * 共有の `createEventSchema` で検証し、JST の入力値を UTC に変換して返す。
 * 「開始は現在より後」はサーバー時刻が正だが、入力ミスにすぐ気づけるよう変更した項目だけ先に確認する
 */
export function validateEventForm(
  values: EventFormValues,
  options: { initial?: EventFormValues; now?: Date } = {},
): ValidationResult {
  const required: FieldErrors = {};
  if (values.startsAt === "") required.startsAt = "開始日時を入力してください";
  if (values.endsAt === "") required.endsAt = "終了日時を入力してください";
  if (values.capacity.trim() === "") required.capacity = "定員を入力してください";
  if (values.categoryId === "") required.categoryId = "カテゴリを選択してください";

  const parsed = createEventSchema.safeParse({
    title: values.title,
    description: values.description,
    location: values.location,
    startsAt: values.startsAt === "" ? undefined : jstLocalToUtcIso(values.startsAt),
    endsAt: values.endsAt === "" ? undefined : jstLocalToUtcIso(values.endsAt),
    capacity: values.capacity.trim() === "" ? undefined : Number(values.capacity),
    registrationDeadline: jstLocalToUtcIsoOrNull(values.registrationDeadline),
    cancelDeadline: jstLocalToUtcIsoOrNull(values.cancelDeadline),
    categoryId: values.categoryId === "" ? undefined : values.categoryId,
    tags: values.tags,
  });

  const errors: FieldErrors = parsed.success ? {} : zodToFieldErrors(parsed.error);
  // 必須の空欄は zod の汎用メッセージより具体的な文言を優先する
  Object.assign(errors, required);

  const now = options.now ?? new Date();
  const changed = (field: keyof EventFormValues) =>
    !options.initial || options.initial[field] !== values[field];
  if (
    !errors.startsAt &&
    changed("startsAt") &&
    new Date(jstLocalToUtcIso(values.startsAt)) <= now
  ) {
    errors.startsAt = "開始日時は現在より後にしてください";
  }
  if (
    !errors.registrationDeadline &&
    values.registrationDeadline !== "" &&
    changed("registrationDeadline") &&
    new Date(jstLocalToUtcIso(values.registrationDeadline)) <= now
  ) {
    errors.registrationDeadline = "登録締切は現在より後にしてください";
  }

  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, input: parsed.data };
}

const sameInstant = (a: string | null, b: string | null) =>
  a === b || (a !== null && b !== null && new Date(a).getTime() === new Date(b).getTime());

/**
 * E4 に送る差分。変更した項目だけを送る。
 * 開催開始後は日時・定員を送ると EVENT_ALREADY_STARTED になるため、変えていない項目は必ず外す
 */
export function buildEventPatch(event: EventDetail, input: CreateEventInput): UpdateEventInput {
  const patch: UpdateEventInput = {};
  if (input.title !== event.title) patch.title = input.title;
  if (input.description !== event.description) patch.description = input.description;
  if (input.location !== event.location) patch.location = input.location;
  if (!sameInstant(input.startsAt, event.startsAt)) patch.startsAt = input.startsAt;
  if (!sameInstant(input.endsAt, event.endsAt)) patch.endsAt = input.endsAt;
  if (input.capacity !== event.capacity) patch.capacity = input.capacity;
  if (!sameInstant(input.registrationDeadline, event.registrationDeadline)) {
    patch.registrationDeadline = input.registrationDeadline;
  }
  if (!sameInstant(input.cancelDeadline, event.cancelDeadline)) {
    patch.cancelDeadline = input.cancelDeadline;
  }
  if (input.categoryId !== event.category.id) patch.categoryId = input.categoryId;
  if ([...input.tags].sort().join("\n") !== [...event.tags].sort().join("\n")) {
    patch.tags = input.tags;
  }
  return patch;
}
