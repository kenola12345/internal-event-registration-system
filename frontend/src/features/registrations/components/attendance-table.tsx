import type { AttendanceStatus, EventRegistrations } from "@template/shared";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatJst } from "@/utils/datetime";

import { useForceCancel, useMarkAttendance } from "../api/registration-queries";
import { ForceCancelDialog } from "./force-cancel-dialog";

type AttendanceTableProps = {
  eventId: string;
  data: EventRegistrations;
  /** 開催開始後のみ true。E2 の permissions.canMarkAttendance をそのまま渡す */
  canMark: boolean;
  /** ADMIN のみ true(強制キャンセルの表示) */
  isAdmin: boolean;
};

const OPTIONS: { status: AttendanceStatus; label: string }[] = [
  { status: "PRESENT", label: "出席" },
  { status: "ABSENT", label: "欠席" },
  { status: "UNMARKED", label: "未マーク" },
];

/** P-06 の出席テーブル。参加確定者ごとに出席 / 欠席 / 未マークを切り替え(R5)、集計を表示する */
export function AttendanceTable({ eventId, data, canMark, isAdmin }: AttendanceTableProps) {
  const mark = useMarkAttendance(eventId);
  const forceCancel = useForceCancel(eventId);
  const [target, setTarget] = useState<{ id: string; name: string } | null>(null);
  const { registrations, summary } = data;

  if (registrations.length === 0) return <EmptyState title="参加確定者はいません" />;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        出席 {summary.present} 名 / 欠席 {summary.absent} 名 / 未マーク {summary.unmarked} 名
      </p>
      {!canMark && <p className="text-sm text-muted">開催開始後にマークできます</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="py-2 pr-4 font-medium">氏名</th>
              <th className="py-2 pr-4 font-medium">登録日時</th>
              <th className="py-2 pr-4 font-medium">出席状態</th>
              {isAdmin && <th className="py-2 font-medium">操作</th>}
            </tr>
          </thead>
          <tbody>
            {registrations.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="py-2 pr-4">{row.user.name}</td>
                <td className="py-2 pr-4">{formatJst(row.registeredAt)}</td>
                <td className="py-2 pr-4">
                  <div
                    role="group"
                    aria-label={`${row.user.name} の出席状態`}
                    className="flex gap-1"
                  >
                    {OPTIONS.map(({ status, label }) => (
                      <Button
                        key={status}
                        variant={row.attendance === status ? "primary" : "secondary"}
                        aria-pressed={row.attendance === status}
                        className="px-3 py-1"
                        disabled={!canMark || mark.isPending}
                        onClick={() => {
                          if (row.attendance !== status) {
                            mark.mutate({ registrationId: row.id, status });
                          }
                        }}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </td>
                {isAdmin && (
                  <td className="py-2">
                    <Button
                      variant="danger"
                      className="px-3 py-1"
                      onClick={() => {
                        setTarget({ id: row.id, name: row.user.name });
                      }}
                    >
                      強制キャンセル
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ForceCancelDialog
        targetName={target?.name ?? null}
        pending={forceCancel.isPending}
        onCancel={() => {
          setTarget(null);
        }}
        onConfirm={() => {
          if (!target) return;
          forceCancel.mutate(target.id, {
            onSettled: () => {
              setTarget(null);
            },
          });
        }}
      />
    </div>
  );
}
