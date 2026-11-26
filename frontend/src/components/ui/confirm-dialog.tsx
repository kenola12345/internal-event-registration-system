import type { ReactNode } from "react";

import { Button } from "./button";
import { Modal } from "./modal";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  /** 本文。操作の影響(例: 繰り上げが発生する)を具体的に書く */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** 取り消せない操作は true(確定ボタンを danger 色にする) */
  danger?: boolean;
  /** 送信中。二重送信を防ぐためボタンを無効にする */
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** 確認ダイアログ。M-01 / M-02 / M-03 / M-04 / M-06 の土台 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "キャンセル",
  danger = false,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} onClose={pending ? () => undefined : onCancel}>
      <div className="text-sm text-muted">{children}</div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={pending}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? "danger-solid" : "primary"}
          onClick={onConfirm}
          disabled={pending}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
