import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type CancelRegistrationDialogProps = {
  open: boolean;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** M-01 参加キャンセル確認。確定で R2 を呼ぶのは呼び出し側(registration-button) */
export function CancelRegistrationDialog({
  open,
  pending,
  onConfirm,
  onCancel,
}: CancelRegistrationDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="参加をキャンセルしますか?"
      confirmLabel="参加をキャンセルする"
      cancelLabel="戻る"
      danger
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>キャンセル期限内のため、キャンセルできます。</p>
      <p className="mt-2">キャンセル後に再登録できるのは、空きがある場合のみです。</p>
    </ConfirmDialog>
  );
}
