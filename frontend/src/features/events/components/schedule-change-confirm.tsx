import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type ScheduleChangeConfirmProps = {
  open: boolean;
  participantCount: number;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** M-02 開催日時変更の確認。参加確定者がいる状態で開始・終了日時を変えるときだけ出す */
export function ScheduleChangeConfirm({
  open,
  participantCount,
  pending,
  onConfirm,
  onCancel,
}: ScheduleChangeConfirmProps) {
  return (
    <ConfirmDialog
      open={open}
      title="開催日時を変更しますか?"
      confirmLabel="変更して保存"
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      参加者 {participantCount} 名がいます。日時を変更すると参加者に変更バナーが表示されます。
    </ConfirmDialog>
  );
}
