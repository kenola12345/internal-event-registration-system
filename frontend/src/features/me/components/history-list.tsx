import type { AttendanceStatus, MyEvents } from "@template/shared";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import { formatJst } from "@/utils/datetime";

const ATTENDANCE_BADGE: Record<
  AttendanceStatus,
  { label: string; tone: "success" | "danger" | "neutral" }
> = {
  PRESENT: { label: "出席", tone: "success" },
  ABSENT: { label: "欠席", tone: "danger" },
  UNMARKED: { label: "未記録", tone: "neutral" },
};

/** 参加履歴。出席状態のバッジと、フィードバックを書く / 編集するリンク(P-07)を出す */
export function HistoryList({ history }: { history: MyEvents["history"] }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold">参加履歴</h3>
      {history.length === 0 ? (
        <p className="rounded-card border border-dashed border-line p-4 text-sm text-muted">
          参加履歴はまだありません。
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-surface">
          {history.map((item) => {
            const badge = ATTENDANCE_BADGE[item.attendance];
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="flex flex-col">
                  <Link to={`/events/${item.id}`} className="font-medium text-brand-600 underline">
                    {item.title}
                  </Link>
                  <span className="text-sm text-muted">
                    {formatJst(item.startsAt, "yyyy/MM/dd(E) HH:mm")}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  <Link
                    to={`/events/${item.id}/feedback`}
                    className="text-sm text-brand-600 underline"
                  >
                    {item.hasFeedback ? "フィードバックを編集する" : "フィードバックを書く"}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
