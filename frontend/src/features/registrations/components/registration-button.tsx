import type { EventDetail } from "@template/shared";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import {
  useCancelRegistration,
  useJoinWaitlist,
  useLeaveWaitlist,
  useRegister,
} from "../api/registration-queries";
import { CancelRegistrationDialog } from "./cancel-registration-dialog";

type RegistrationButtonProps = {
  /** E2 のレスポンス。ロールや日時はここで再計算せず permissions と myStatus だけで描画する */
  event: EventDetail;
};

/** 参加系の 1 つのボタン。マニフェスト 4 章の状態(主催者 / 受付終了 / 参加登録 / 待機登録 / キャンセル / 期限切れ / 待機中)を切り替える */
export function RegistrationButton({ event }: RegistrationButtonProps) {
  const { id: eventId, myStatus, permissions } = event;
  const register = useRegister(eventId);
  const joinWaitlist = useJoinWaitlist(eventId);
  const cancel = useCancelRegistration(eventId);
  const leaveWaitlist = useLeaveWaitlist(eventId);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  // 主催者は参加者とは別管理なのでボタンを出さない
  if (myStatus.kind === "ORGANIZER") return null;

  if (myStatus.kind === "WAITLISTED") {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm font-medium">{myStatus.rank} 番目で待機中</p>
        <Button
          variant="secondary"
          disabled={leaveWaitlist.isPending}
          onClick={() => {
            leaveWaitlist.mutate();
          }}
        >
          待機を解除
        </Button>
      </div>
    );
  }

  if (myStatus.kind === "REGISTERED") {
    if (!permissions.canCancel) {
      return (
        <Button variant="secondary" disabled>
          キャンセル期限切れ
        </Button>
      );
    }
    return (
      <>
        <Button
          variant="danger"
          className="border border-danger"
          onClick={() => {
            setConfirmingCancel(true);
          }}
        >
          キャンセル
        </Button>
        <CancelRegistrationDialog
          open={confirmingCancel}
          pending={cancel.isPending}
          onCancel={() => {
            setConfirmingCancel(false);
          }}
          onConfirm={() => {
            // 409(期限切れなど)でも閉じる: トーストで理由を出し、詳細の再取得でボタンが切り替わる
            cancel.mutate(undefined, {
              onSettled: () => {
                setConfirmingCancel(false);
              },
            });
          }}
        />
      </>
    );
  }

  // myStatus.kind === "NONE"
  if (permissions.canRegister) {
    return (
      <Button
        disabled={register.isPending}
        onClick={() => {
          register.mutate();
        }}
      >
        {register.isPending ? "登録中…" : "参加登録"}
      </Button>
    );
  }
  if (permissions.canJoinWaitlist) {
    return (
      <Button
        disabled={joinWaitlist.isPending}
        onClick={() => {
          joinWaitlist.mutate();
        }}
      >
        {joinWaitlist.isPending ? "登録中…" : "キャンセル待ちに登録"}
      </Button>
    );
  }
  return (
    <Button variant="secondary" disabled>
      受付終了
    </Button>
  );
}
