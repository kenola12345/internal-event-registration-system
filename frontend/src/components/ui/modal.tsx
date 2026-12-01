import { type ReactNode, type SyntheticEvent, useEffect, useId, useRef } from "react";

type ModalProps = {
  open: boolean;
  /** 見出し。スクリーンリーダーがダイアログ名として読むため必須 */
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * モーダルの外枠(`<dialog>` ベース)。開いている間だけ描画するので、閉じるとフォームの入力も破棄される。
 * Esc・背景クリックで閉じ、閉じたら開く前にフォーカスしていた要素へ戻す。
 */
export function Modal({ open, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previouslyFocused = document.activeElement;
    // jsdom など showModal が無い環境では open 属性で代用する
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    // キー操作(Esc)がダイアログに届くよう、中にフォーカスが無ければダイアログ自身へ移す
    if (!dialog.contains(document.activeElement)) dialog.focus();
    return () => {
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open]);

  if (!open) return null;

  function requestClose(event: SyntheticEvent) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={requestClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") requestClose(event);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md animate-pop-in rounded-card border border-line bg-surface p-0 text-ink backdrop:animate-fade-in backdrop:bg-ink/40"
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
