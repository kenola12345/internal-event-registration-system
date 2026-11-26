import { createContext, useContext } from "react";

export type ToastKind = "success" | "error" | "warning";

export type ToastApi = {
  /** 画面右下に一時的なメッセージを出す。error / warning は自動で消えるまで長めに表示する */
  show: (kind: ToastKind, message: string) => void;
};

export const ToastContext = createContext<ToastApi | null>(null);

/** トースト表示。ToastProvider(app/provider.tsx)の内側でのみ使える */
export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error("useToast は ToastProvider の内側で使ってください");
  return api;
}
