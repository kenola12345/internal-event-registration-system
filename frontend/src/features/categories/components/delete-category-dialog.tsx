import type { CategoryWithUsage } from "@template/shared";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ErrorMessage } from "@/components/ui/error-message";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";

import { useDeleteCategory } from "../api/category-admin-queries";

type DeleteCategoryDialogProps = {
  /** null のとき閉じる */
  category: CategoryWithUsage | null;
  onClose: () => void;
};

/** M-06 カテゴリ削除確認。使用中(409 CATEGORY_IN_USE)は削除ではなく無効化を案内する */
export function DeleteCategoryDialog({ category, onClose }: DeleteCategoryDialogProps) {
  const remove = useDeleteCategory();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  function close() {
    setError(null);
    onClose();
  }

  function confirm() {
    if (!category) return;
    remove.mutate(category.id, {
      onSuccess: () => {
        toast.show("success", "カテゴリを削除しました");
        close();
      },
      onError: (err) => {
        setError(
          err instanceof ApiError && err.code === "CATEGORY_IN_USE"
            ? "このカテゴリはイベントで使われているため削除できません。代わりに「無効にする」を使ってください。"
            : err instanceof ApiError
              ? err.message
              : "削除できませんでした",
        );
      },
    });
  }

  return (
    <ConfirmDialog
      open={category !== null}
      title="カテゴリを削除しますか?"
      confirmLabel="削除する"
      danger
      pending={remove.isPending}
      onConfirm={confirm}
      onCancel={close}
    >
      <p>「{category?.name}」を削除します。この操作は元に戻せません。</p>
      {error && (
        <div className="mt-2">
          <ErrorMessage message={error} />
        </div>
      )}
    </ConfirmDialog>
  );
}
