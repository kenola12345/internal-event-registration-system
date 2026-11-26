import type { FieldError } from "@template/shared";
import type { ZodError } from "zod";

/** フィールド名 → メッセージ。フォームの各欄の `error` にそのまま渡せる形 */
export type FieldErrors = Partial<Record<string, string>>;

/** Zod の検証エラーを FieldErrors にする。同じ欄に複数あるときは最初のメッセージを使う */
export function zodToFieldErrors(error: ZodError): FieldErrors {
  const result: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.map(String).join(".");
    result[field] ??= issue.message;
  }
  return result;
}

/** サーバーの `details`(VALIDATION_ERROR など)を FieldErrors にする */
export function detailsToFieldErrors(details: FieldError[] | undefined): FieldErrors {
  const result: FieldErrors = {};
  for (const { field, message } of details ?? []) {
    result[field] ??= message;
  }
  return result;
}
