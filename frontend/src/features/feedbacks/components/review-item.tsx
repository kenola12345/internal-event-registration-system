import type { Feedback } from "@template/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatJst } from "@/utils/datetime";

import { StarRating } from "./star-rating";

type ReviewItemProps = {
  feedback: Feedback;
  isAdmin: boolean;
  /** 非公開化 / 再公開の送信中は無効化する */
  isToggling?: boolean;
  onToggleVisibility?: (feedback: Feedback) => void;
};

/** レビュー 1 件。投稿者名は API が出してよい場合だけ author に入れてくるので、null なら「匿名」 */
export function ReviewItem({
  feedback,
  isAdmin,
  isToggling = false,
  onToggleVisibility,
}: ReviewItemProps) {
  return (
    <li className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <StarRating value={feedback.rating} />
        {feedback.isHidden && <Badge tone="warning">非公開</Badge>}
        {feedback.isMine && <Badge tone="brand">あなたの投稿</Badge>}
      </div>
      <p className="text-sm break-words whitespace-pre-wrap">{feedback.comment}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p>
          {feedback.author?.name ?? "匿名"}
          {isAdmin && feedback.isAnonymous && "(匿名で投稿)"}
          <span className="mx-1">・</span>
          <time dateTime={feedback.createdAt}>{formatJst(feedback.createdAt)}</time>
        </p>
        {isAdmin && onToggleVisibility && (
          <Button
            variant="secondary"
            disabled={isToggling}
            onClick={() => {
              onToggleVisibility(feedback);
            }}
          >
            {feedback.isHidden ? "再公開する" : "非公開にする"}
          </Button>
        )}
      </div>
    </li>
  );
}
