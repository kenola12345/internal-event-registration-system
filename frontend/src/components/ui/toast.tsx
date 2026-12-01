import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";

import { type ToastApi, ToastContext, type ToastKind } from "@/hooks/use-toast";

type ToastItem = { id: number; kind: ToastKind; message: string };

const KIND_CLASSES: Record<ToastKind, string> = {
  success: "border-success bg-success-soft text-success",
  error: "border-danger bg-danger-soft text-danger",
  warning: "border-warning bg-warning-soft text-warning",
};

const DISMISS_MS: Record<ToastKind, number> = { success: 4000, warning: 8000, error: 8000 };

/** トーストの表示領域とコンテキストを提供する。app/provider.tsx で 1 度だけ配置する */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback<ToastApi["show"]>(
    (kind, message) => {
      const id = nextId.current++;
      setToasts((current) => [...current, { id, kind, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, DISMISS_MS[kind]);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.kind === "error" ? "alert" : "status"}
            className={`flex w-full animate-toast-in items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${KIND_CLASSES[toast.kind]}`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              aria-label="閉じる"
              onClick={() => {
                dismiss(toast.id);
              }}
              className="shrink-0 font-medium"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
