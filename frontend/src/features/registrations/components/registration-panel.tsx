import type { EventDetail } from "@template/shared";

import { formatJst } from "@/utils/datetime";

import { RegistrationButton } from "./registration-button";

type RegistrationPanelProps = {
  /** E2 のレスポンス。permissions / myStatus はここから読む */
  event: EventDetail;
};

const DATE_PATTERN = "M/d(E) HH:mm";

/** P-03 の参加パネル。空き状況・締切・期限と、状態に応じた 1 つのボタンを表示する */
export function RegistrationPanel({ event }: RegistrationPanelProps) {
  // 未設定の締切・期限は「開催開始まで」(マニフェスト 3-3)なので開始日時を表示する
  const registrationDeadline = event.registrationDeadline ?? event.startsAt;
  const cancelDeadline = event.cancelDeadline ?? event.startsAt;

  return (
    <section
      aria-label="参加状況"
      className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4"
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">定員</dt>
        <dd>{event.capacity} 名</dd>
        <dt className="text-muted">参加</dt>
        <dd>{event.registeredCount} 名</dd>
        <dt className="text-muted">残り席</dt>
        <dd>{event.remainingSeats} 席</dd>
        <dt className="text-muted">キャンセル待ち</dt>
        <dd>{event.waitlistCount} 人</dd>
        <dt className="text-muted">登録締切</dt>
        <dd>{formatJst(registrationDeadline, DATE_PATTERN)}</dd>
        <dt className="text-muted">キャンセル期限</dt>
        <dd>{formatJst(cancelDeadline, DATE_PATTERN)}</dd>
      </dl>
      <RegistrationButton event={event} />
    </section>
  );
}
