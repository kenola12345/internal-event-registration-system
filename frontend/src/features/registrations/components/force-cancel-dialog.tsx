import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type ForceCancelDialogProps = {
  /** 対象者名。null のとき閉じる */
  targetName: string | null;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** M-04 強制キャンセル確認(ADMIN のみ)。確定で R4 を呼ぶのは呼び出し側 */
export function ForceCancelDialog({
  targetName,
  pending,
  onConfirm,
  onCancel,
}: ForceCancelDialogProps) {
  return (
    <ConfirmDialog
      open={targetName !== null}
      title="参加を強制キャンセルしますか?"
      confirmLabel="強制キャンセルする"
      cancelLabel="戻る"
      danger
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>{targetName} さんの参加を取り消します。</p>
      <p className="mt-2">
        キャンセル期限は無視されます。開催前の場合は、先頭の待機者が繰り上がります。
      </p>
    </ConfirmDialog>
  );
}
