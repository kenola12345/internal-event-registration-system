import type { EventDetail } from "@template/shared";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";

import { DeleteEventButton } from "./delete-event-button";

const ACTION_LINK_CLASS =
  "rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-brand-50";

/** P-03 の見出し部。編集・出席管理・削除は `permissions` だけで出し分ける(ロールをフロントで再計算しない) */
export function EventHeader({ event }: { event: EventDetail }) {
  const { permissions } = event;
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{event.category.name}</Badge>
          {event.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1" aria-label="タグ">
              {event.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={{
                      pathname: "/events",
                      search: `?${new URLSearchParams({ tag }).toString()}`,
                    }}
                    className="text-xs text-brand-600 hover:underline"
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <h2 className="text-xl font-semibold">{event.title}</h2>
      </div>
      <div className="flex flex-wrap gap-2">
        {permissions.canEdit && (
          <Link to={`/events/${event.id}/edit`} className={ACTION_LINK_CLASS}>
            編集
          </Link>
        )}
        {permissions.canManageAttendance && (
          <Link to={`/events/${event.id}/attendance`} className={ACTION_LINK_CLASS}>
            出席管理
          </Link>
        )}
        {permissions.canEdit && (
          <DeleteEventButton
            eventId={event.id}
            title={event.title}
            registeredCount={event.registeredCount}
            waitlistCount={event.waitlistCount}
          />
        )}
      </div>
    </header>
  );
}
