import { useParams } from "react-router";

import { ApiErrorView } from "@/components/api-error-view";
import { Spinner } from "@/components/ui/spinner";
import { useMe } from "@/features/auth/api/auth-queries";
import {
  useEventRegistrations,
  useEventTitle,
} from "@/features/registrations/api/registration-queries";
import { AttendanceTable } from "@/features/registrations/components/attendance-table";
import { WaitlistTable } from "@/features/registrations/components/waitlist-table";

/** P-06 出席管理(主催者・ADMIN)。403 は P-10、404 は P-11 を表示する */
export function AttendancePage() {
  const { eventId = "" } = useParams();
  const { user } = useMe();
  const event = useEventTitle(eventId);
  const registrations = useEventRegistrations(eventId);

  // R3 が 403 を返す(権限なし)場合は、イベント名より先に権限エラーを見せる
  const error = registrations.error ?? event.error;
  if (error) {
    return (
      <ApiErrorView
        error={error}
        onRetry={() => {
          void event.refetch();
          void registrations.refetch();
        }}
      />
    );
  }
  if (!event.data || !registrations.data) return <Spinner />;

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold">出席管理: {event.data.title}</h2>
      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">参加確定者</h3>
        <AttendanceTable
          eventId={eventId}
          data={registrations.data}
          canMark={event.data.permissions.canMarkAttendance}
          isAdmin={user?.role === "ADMIN"}
        />
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="font-semibold">キャンセル待ち</h3>
        <WaitlistTable waitlist={registrations.data.waitlist} />
      </section>
    </div>
  );
}
