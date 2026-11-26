import { ApiErrorView } from "@/components/api-error-view";
import { Spinner } from "@/components/ui/spinner";
import { useMyEvents, useMyStats } from "@/features/me/api/me-queries";
import { HistoryList } from "@/features/me/components/history-list";
import { MyEventSection } from "@/features/me/components/my-event-section";
import { MyStatsView } from "@/features/me/components/my-stats";

/** P-08 マイページ。統計(M2)と、主催・参加予定・キャンセル待ち・履歴(M1)を並べる */
export function MyPage() {
  const stats = useMyStats();
  const events = useMyEvents();

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">マイページ</h2>
      {stats.isPending ? (
        <Spinner />
      ) : stats.isError ? (
        <ApiErrorView error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <MyStatsView stats={stats.data} />
      )}
      {events.isPending ? (
        <Spinner />
      ) : events.isError ? (
        <ApiErrorView error={events.error} onRetry={() => void events.refetch()} />
      ) : (
        <>
          <MyEventSection
            title="主催予定"
            events={events.data.organizing}
            emptyMessage="主催予定のイベントはありません。"
          />
          <MyEventSection
            title="主催済み"
            events={events.data.organizedPast}
            emptyMessage="主催済みのイベントはありません。"
          />
          <MyEventSection
            title="参加予定"
            events={events.data.registered}
            emptyMessage="参加予定のイベントはありません。"
          />
          <MyEventSection
            title="キャンセル待ち"
            events={events.data.waitlisted}
            emptyMessage="キャンセル待ちのイベントはありません。"
          />
          <HistoryList history={events.data.history} />
        </>
      )}
    </div>
  );
}
