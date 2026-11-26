import { useState } from "react";

import { ApiErrorView } from "@/components/api-error-view";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCategories } from "@/features/categories/api/category-queries";
import { CategoryFormModal } from "@/features/categories/components/category-form-modal";
import { CategoryTable } from "@/features/categories/components/category-table";

/** P-09 カテゴリ管理(ADMIN 専用。ガードは router 側)。無効なカテゴリも使用件数つきで一覧する */
export function AdminCategoriesPage() {
  const categories = useCategories({ includeInactive: true });
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">カテゴリ管理</h2>
        <Button
          onClick={() => {
            setAdding(true);
          }}
        >
          ＋カテゴリ追加
        </Button>
      </div>
      {categories.isPending ? (
        <Spinner />
      ) : categories.isError ? (
        <ApiErrorView error={categories.error} onRetry={() => void categories.refetch()} />
      ) : (
        <CategoryTable categories={categories.data} />
      )}
      <CategoryFormModal
        open={adding}
        onClose={() => {
          setAdding(false);
        }}
      />
    </div>
  );
}
