import type { MyEventStatus } from "@template/shared";

import { formatJst } from "@/utils/datetime";

type ScheduleChangedBannerProps = {
  scheduleChangedAt: string | null;
  myStatus: MyEventStatus;
};

/** 参加確定者だけに日時変更を知らせる。待機中・未参加の人には関係が薄いため出さない */
export function ScheduleChangedBanner({ scheduleChangedAt, myStatus }: ScheduleChangedBannerProps) {
  if (!scheduleChangedAt || myStatus.kind !== "REGISTERED") return null;
  return (
    <div
      role="status"
      className="rounded-lg border border-warning bg-warning-soft px-4 py-3 text-sm text-warning"
    >
      開催日時が変更されました({formatJst(scheduleChangedAt, "yyyy/MM/dd HH:mm")} 更新)
    </div>
  );
}
