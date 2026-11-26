import { loginSchema } from "@template/shared";
import { describe, expect, it } from "vitest";

import { detailsToFieldErrors, zodToFieldErrors } from "./form-errors";

describe("form-errors", () => {
  it("Zod のエラーを欄ごとの最初のメッセージにする", () => {
    const parsed = loginSchema.safeParse({ email: "x", password: "" });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const errors = zodToFieldErrors(parsed.error);
    expect(Object.keys(errors).sort()).toEqual(["email", "password"]);
  });

  it("サーバーの details を欄ごとのメッセージにする", () => {
    expect(
      detailsToFieldErrors([
        { field: "endsAt", message: "終了日時は開始日時より後にしてください" },
        { field: "endsAt", message: "二つ目は無視" },
      ]),
    ).toEqual({ endsAt: "終了日時は開始日時より後にしてください" });
    expect(detailsToFieldErrors(undefined)).toEqual({});
  });
});
