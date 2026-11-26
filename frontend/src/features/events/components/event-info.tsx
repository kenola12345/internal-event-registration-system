import type { EventDetail } from "@template/shared";

import { formatJst } from "@/utils/datetime";

import { formatJstWithWeekday } from "../utils/format-event-date";

const DATETIME = (iso: string) => formatJstWithWeekday(iso, true);

/** P-03 の基本情報(日時・場所・主催者・締切・期限・説明・参加者・空き状況) */
export function EventInfo({ event }: { event: EventDetail }) {
  // 締切・期限が未設定なら「開催開始まで」なので開始日時を表示する(マニフェスト 4.3)
  const registrationDeadline = event.registrationDeadline ?? event.startsAt;
  const cancelDeadline = event.cancelDeadline ?? event.startsAt;

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted">日時</dt>
        <dd>
          {DATETIME(event.startsAt)} 〜 {formatJst(event.endsAt, "HH:mm")} (JST)
        </dd>
        <dt className="text-muted">場所</dt>
        <dd>{event.location ?? "未定"}</dd>
        <dt className="text-muted">主催者</dt>
        <dd>{event.organizer.name}</dd>
        <dt className="text-muted">登録締切</dt>
        <dd>{DATETIME(registrationDeadline)}</dd>
        <dt className="text-muted">キャンセル期限</dt>
        <dd>{DATETIME(cancelDeadline)}</dd>
        <dt className="text-muted">空き状況</dt>
        <dd>
          定員 {event.capacity} 名 / 参加 {event.registeredCount} 名 /{" "}
          {event.remainingSeats === 0 ? "満席" : `残り ${String(event.remainingSeats)} 席`}
          {event.waitlistCount > 0 && `(キャンセル待ち ${String(event.waitlistCount)} 名)`}
        </dd>
      </dl>

      <section aria-labelledby="event-description-heading" className="flex flex-col gap-2">
        <h3 id="event-description-heading" className="text-sm font-semibold">
          説明
        </h3>
        <p className="text-sm whitespace-pre-wrap">{event.description}</p>
      </section>

      <section aria-labelledby="event-participants-heading" className="flex flex-col gap-2">
        <h3 id="event-participants-heading" className="text-sm font-semibold">
          参加者({event.participants.length})
        </h3>
        {event.participants.length === 0 ? (
          <p className="text-sm text-muted">まだ参加者はいません</p>
        ) : (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {event.participants.map((participant) => (
              <li key={participant.id}>{participant.name}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
