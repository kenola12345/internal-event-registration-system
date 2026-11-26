import type { EventSummary, MyEventStatus } from "@template/shared";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";

import { formatJstWithWeekday } from "../utils/format-event-date";

/** 自分の状態のバッジ。NONE は何も出さない */
function MyStatusBadge({ status }: { status: MyEventStatus }) {
  switch (status.kind) {
    case "ORGANIZER":
      return <Badge tone="brand">主催</Badge>;
    case "REGISTERED":
      return <Badge tone="success">参加登録済み</Badge>;
    case "WAITLISTED":
      return <Badge tone="warning">{status.rank} 番目で待機中</Badge>;
    case "NONE":
      return null;
  }
}

/** 一覧の 1 件。タグは詳細リンクとは別のリンクにして、クリックで `?tag=` 絞り込みにする */
export function EventCard({ event }: { event: EventSummary }) {
  const isFull = event.remainingSeats === 0;
  return (
    <article className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">{event.category.name}</Badge>
        <MyStatusBadge status={event.myStatus} />
      </div>
      <h3 className="text-base font-semibold">
        <Link to={`/events/${event.id}`} className="hover:underline">
          {event.title}
        </Link>
      </h3>
      {event.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label="タグ">
          {event.tags.map((tag) => (
            <li key={tag}>
              <Link
                to={{ pathname: "/events", search: `?${new URLSearchParams({ tag }).toString()}` }}
                className="text-xs text-brand-600 hover:underline"
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <dl className="flex flex-col gap-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted">日時</dt>
          <dd>{formatJstWithWeekday(event.startsAt)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">主催</dt>
          <dd>{event.organizer.name}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">定員</dt>
          <dd>
            {event.registeredCount} / {event.capacity} 名
            <span className={isFull ? "ml-2 text-danger" : "ml-2 text-muted"}>
              {isFull ? "満席" : `残り ${String(event.remainingSeats)} 席`}
            </span>
          </dd>
        </div>
      </dl>
    </article>
  );
}
