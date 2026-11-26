import type { MyStats } from "@template/shared";

/** 出席率は 0〜1 で届く。出席 + 欠席が 0 件なら null なので「-」にする */
export function formatAttendanceRate(rate: number | null): string {
  return rate === null ? "-" : `${String(Math.round(rate * 100))}%`;
}

/** マイページの統計。累計参加数・出席率は数値、カテゴリ別は横棒(最大件数を 100% とする) */
export function MyStatsView({ stats }: { stats: MyStats }) {
  const max = Math.max(1, ...stats.byCategory.map((item) => item.count));

  return (
    <section aria-labelledby="my-stats-heading" className="flex flex-col gap-3">
      <h3 id="my-stats-heading" className="text-lg font-semibold">
        統計
      </h3>
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-card border border-line bg-surface p-4">
          <dt className="text-sm text-muted">累計参加数</dt>
          <dd className="text-2xl font-semibold">{stats.participationCount}</dd>
        </div>
        <div className="rounded-card border border-line bg-surface p-4">
          <dt className="text-sm text-muted">出席率</dt>
          <dd className="text-2xl font-semibold">{formatAttendanceRate(stats.attendanceRate)}</dd>
        </div>
      </dl>
      <div className="rounded-card border border-line bg-surface p-4">
        <h4 className="mb-2 text-sm font-medium">カテゴリ別の参加数</h4>
        {stats.byCategory.length === 0 ? (
          <p className="text-sm text-muted">参加したイベントはまだありません。</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {stats.byCategory.map(({ category, count }) => (
              <li key={category.id} className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 truncate">{category.name}</span>
                <div className="h-3 flex-1 rounded-full bg-page">
                  <div
                    role="meter"
                    aria-label={`${category.name}の参加数`}
                    aria-valuenow={count}
                    aria-valuemin={0}
                    aria-valuemax={max}
                    className="h-3 rounded-full bg-brand-500"
                    style={{ width: `${String((count / max) * 100)}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
