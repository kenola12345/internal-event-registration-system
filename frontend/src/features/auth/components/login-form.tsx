import { loginSchema } from "@template/shared";
import { type SubmitEvent, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FormField } from "@/components/ui/form-field";
import { ApiError } from "@/lib/api-client";
import { type FieldErrors, zodToFieldErrors } from "@/lib/form-errors";

import { useLogin } from "../api/auth-queries";

/** 共有スキーマのメッセージは英語のため、画面には日本語の文言を出す(検証ルール自体は共有スキーマに従う) */
const FIELD_MESSAGES: Record<string, string> = {
  email: "有効なメールアドレスを入力してください",
  password: "パスワードを入力してください",
};

/** returnTo は自サイト内のパスだけ受け付ける。外部 URL へ飛ばされるオープンリダイレクトを防ぐため */
function resolveReturnTo(state: unknown): string {
  const returnTo =
    typeof state === "object" && state !== null && "returnTo" in state ? state.returnTo : undefined;
  if (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return "/events";
}

/** ログインフォーム。共有 Zod スキーマで検証し、サーバーのエラー(401 など)はフォーム上部に出す */
export function LoginForm() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      const errors = zodToFieldErrors(parsed.error);
      setFieldErrors(
        Object.fromEntries(
          Object.keys(errors).map((field) => [field, FIELD_MESSAGES[field] ?? errors[field]]),
        ),
      );
      return;
    }
    setFieldErrors({});
    setFormError(null);
    login.mutate(parsed.data, {
      // ガードの /events リダイレクトより先に、元のページ(returnTo)へ戻す
      onSuccess: () => void navigate(resolveReturnTo(location.state), { replace: true }),
      onError: (err) => {
        setFormError(err instanceof ApiError ? err.message : "ログインできませんでした");
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {formError && <ErrorMessage message={formError} />}
      <FormField
        id="email"
        name="email"
        type="email"
        label="メールアドレス"
        autoComplete="email"
        error={fieldErrors.email}
      />
      <FormField
        id="password"
        name="password"
        type="password"
        label="パスワード"
        autoComplete="current-password"
        error={fieldErrors.password}
      />
      <Button type="submit" disabled={login.isPending}>
        ログイン
      </Button>
    </form>
  );
}
