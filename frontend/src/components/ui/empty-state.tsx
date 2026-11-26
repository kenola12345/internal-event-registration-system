import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  /** 次の行動の案内(例: 条件を変えてください)。操作ボタンなどを渡してもよい */
  children?: ReactNode;
};

/** 一覧が 0 件のときの表示。データ取得に失敗した場合とは区別して使う */
export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-line p-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="text-sm text-muted">{children}</div>}
    </div>
  );
}
