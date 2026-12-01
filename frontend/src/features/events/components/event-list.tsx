import { ApiErrorView } from "@/components/api-error-view";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Spinner } from "@/components/ui/spinner";

import { useEvents } from "../api/event-queries";
import type { EventFilters } from "../api/events.api";
import { EventCard } from "./event-card";

type EventListProps = {
  filters: EventFilters;
  onPageChange: (page: number) => void;
};

/** カードのグリッド(スマートフォン幅は 1 列)。読み込み中・エラー・空の 3 状態とページングを持つ */
export function EventList({ filters, onPageChange }: EventListProps) {
  const { data, isPending, isError, error, refetch } = useEvents(filters);

  if (isPending) return <Spinner />;
  if (isError) {
    return (
      <ApiErrorView
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }
  if (data.items.length === 0) {
    return (
      <EmptyState title="該当するイベントがありません">
        検索条件を変えるか、「過去のイベントも表示」をお試しください。
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((event, index) => (
          <li
            key={event.id}
            // 件数が多くても最後のカードが遅れすぎないよう、ずらしは 8 件目で頭打ちにする
            style={{ animationDelay: `${String(Math.min(index, 8) * 40)}ms` }}
            className="flex animate-fade-up flex-col [&>article]:flex-1"
          >
            <EventCard event={event} />
          </li>
        ))}
      </ul>
      <Pagination
        page={data.page}
        limit={data.limit}
        total={data.total}
        onPageChange={onPageChange}
      />
    </div>
  );
}
