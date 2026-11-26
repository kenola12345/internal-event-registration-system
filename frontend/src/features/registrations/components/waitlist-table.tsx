import type { EventRegistrations } from "@template/shared";

import { EmptyState } from "@/components/ui/empty-state";
import { formatJst } from "@/utils/datetime";

type WaitlistTableProps = {
  waitlist: EventRegistrations["waitlist"];
};

/** P-06 のキャンセル待ちリスト(順位・氏名・登録日時)。順位は API が position 昇順で計算済み */
export function WaitlistTable({ waitlist }: WaitlistTableProps) {
  if (waitlist.length === 0) return <EmptyState title="キャンセル待ちはいません" />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-2 pr-4 font-medium">順位</th>
            <th className="py-2 pr-4 font-medium">氏名</th>
            <th className="py-2 font-medium">登録日時</th>
          </tr>
        </thead>
        <tbody>
          {waitlist.map((entry) => (
            <tr key={entry.id} className="border-t border-line">
              <td className="py-2 pr-4">{entry.rank}</td>
              <td className="py-2 pr-4">{entry.user.name}</td>
              <td className="py-2">{formatJst(entry.joinedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
