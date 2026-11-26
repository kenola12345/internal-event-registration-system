import { type Category, createCategorySchema } from "@template/shared";
import { type SubmitEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { FormField } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";
import { detailsToFieldErrors, type FieldErrors, zodToFieldErrors } from "@/lib/form-errors";

import { useCreateCategory, useUpdateCategory } from "../api/category-admin-queries";

type CategoryFormModalProps = {
  open: boolean;
  /** 指定すると編集(C3)、省略すると追加(C2) */
  category?: Category | undefined;
  onClose: () => void;
};

/** M-05 カテゴリ追加・編集。名前の重複(CATEGORY_NAME_TAKEN)は名前欄の下に出す */
export function CategoryFormModal({ open, category, onClose }: CategoryFormModalProps) {
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const toast = useToast();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const pending = create.isPending || update.isPending;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    // 空欄の表示順は 0 扱い(スキーマの既定値)
    const parsed = createCategorySchema.safeParse({
      name: raw.name,
      sortOrder: raw.sortOrder === "" ? undefined : Number(raw.sortOrder),
    });
    if (!parsed.success) {
      const errors = zodToFieldErrors(parsed.error);
      if (errors.sortOrder) errors.sortOrder = "表示順は 0〜999 の整数で入力してください";
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setFormError(null);

    const handlers = {
      onSuccess: () => {
        toast.show("success", category ? "カテゴリを更新しました" : "カテゴリを追加しました");
        onClose();
      },
      onError: (err: unknown) => {
        if (err instanceof ApiError && err.code === "CATEGORY_NAME_TAKEN") {
          setFieldErrors({ name: "このカテゴリ名はすでに使われています" });
        } else if (err instanceof ApiError && err.details?.length) {
          setFieldErrors(detailsToFieldErrors(err.details));
        } else {
          setFormError(err instanceof ApiError ? err.message : "保存できませんでした");
        }
      },
    };
    if (category) update.mutate({ categoryId: category.id, input: parsed.data }, handlers);
    else create.mutate(parsed.data, handlers);
  }

  return (
    <Modal open={open} title={category ? "カテゴリを編集" : "カテゴリを追加"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <FormField
          id="category-name"
          name="name"
          label="カテゴリ名(30 文字以内)"
          defaultValue={category?.name ?? ""}
          error={fieldErrors.name}
        />
        <FormField
          id="category-sort-order"
          name="sortOrder"
          type="number"
          inputMode="numeric"
          label="表示順(小さいほど先頭)"
          defaultValue={category?.sortOrder ?? 0}
          error={fieldErrors.sortOrder}
        />
        {formError && <ErrorMessage message={formError} />}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            キャンセル
          </Button>
          <Button type="submit" disabled={pending}>
            保存
          </Button>
        </div>
      </form>
    </Modal>
  );
}
