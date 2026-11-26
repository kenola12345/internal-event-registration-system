import { ApiError } from "@/lib/api-client";

import { ForbiddenView, NotFoundView } from "./page-status";
import { Button } from "./ui/button";
import { ErrorMessage } from "./ui/error-message";

type ApiErrorViewProps = {
  error: unknown;
  /** 再試行(refetch)。403 / 404 では出さない(再試行しても結果は変わらない) */
  onRetry?: () => void;
};

/** 読み込み失敗の共通表示。403 → P-10、404 → P-11、それ以外 → 再試行付きのエラー */
export function ApiErrorView({ error, onRetry }: ApiErrorViewProps) {
  if (error instanceof ApiError) {
    if (error.isForbidden) return <ForbiddenView />;
    if (error.isNotFound) return <NotFoundView />;
  }
  const message = error instanceof ApiError ? error.message : "読み込みに失敗しました";
  return (
    <div className="flex flex-col items-start gap-3">
      <ErrorMessage message={message} />
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          再試行
        </Button>
      )}
    </div>
  );
}
