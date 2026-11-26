import type { EventSummary } from "@template/shared";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import { formatJst } from "@/utils/datetime";

type MyEventSectionProps = {
  title: string;
  events: EventSummary[];
  /** 0 件のときの文言 */
  emptyMessage: string;
};

/** myStatus に応じた状態ラベル。キャンセル待ちは順位を添える */
function StatusBadge({ event }: { event: EventSummary }) {
  switch (event.myStatus.kind) {
    case "ORGANIZER":
      return <Badge tone="brand">主催</Badge>;
    case "REGISTERED":
      return <Badge tone="success">参加予定</Badge>;
    case "WAITLISTED":
      return <Badge tone="warning">キャンセル待ち {event.myStatus.rank} 番目</Badge>;
    case "NONE":
      return null;
  }
}

/** 区分見出し + イベントの簡易リスト + 空の状態。P-08 の主催・参加予定・キャンセル待ちで共通に使う */
export function MyEventSection({ title, events, emptyMessage }: MyEventSectionProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold">{title}</h3>
      {events.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-4 text-sm text-muted">
          {emptyMessage}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="flex flex-col">
                <Link to={`/events/${event.id}`} className="font-medium text-brand-600 underline">
                  {event.title}
                </Link>
                <span className="text-sm text-muted">
                  {formatJst(event.startsAt, "yyyy/MM/dd(E) HH:mm")}
                </span>
              </div>
              <StatusBadge event={event} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
