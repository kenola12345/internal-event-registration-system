import type { CategoryWithUsage } from "@template/shared";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/hooks/use-toast";
import { ApiError } from "@/lib/api-client";

import { useUpdateCategory } from "../api/category-admin-queries";
import { CategoryFormModal } from "./category-form-modal";
import { DeleteCategoryDialog } from "./delete-category-dialog";

/** P-09 のカテゴリ一覧。有効/無効の切替(C3)、編集(M-05)、削除(M-06)の入口を持つ */
export function CategoryTable({ categories }: { categories: CategoryWithUsage[] }) {
  const update = useUpdateCategory();
  const toast = useToast();
  const [editing, setEditing] = useState<CategoryWithUsage | null>(null);
  const [deleting, setDeleting] = useState<CategoryWithUsage | null>(null);

  if (categories.length === 0) {
    return (
      <EmptyState title="カテゴリがありません">「＋カテゴリ追加」から作成してください。</EmptyState>
    );
  }

  function toggleActive(category: CategoryWithUsage) {
    update.mutate(
      { categoryId: category.id, input: { isActive: !category.isActive } },
      {
        onSuccess: () => {
          toast.show(
            "success",
            category.isActive ? "カテゴリを無効にしました" : "カテゴリを有効にしました",
          );
        },
        onError: (err) => {
          toast.show("error", err instanceof ApiError ? err.message : "更新できませんでした");
        },
      },
    );
  }

  return (
    <>
      {/* SP でははみ出す分だけ横スクロールさせる(列を潰さない) */}
      <div className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">
                カテゴリ名
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                表示順
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                状態
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                使用件数
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => {
              const eventCount = category.eventCount ?? 0;
              return (
                <tr key={category.id} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-2 font-medium">{category.name}</td>
                  <td className="px-4 py-2">{category.sortOrder}</td>
                  <td className="px-4 py-2">
                    <Badge tone={category.isActive ? "success" : "neutral"}>
                      {category.isActive ? "有効" : "無効"}
                    </Badge>
                  </td>
                  <td className="px-4 py-2">{eventCount}</td>
                  <td className="px-4 py-2">
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditing(category);
                        }}
                      >
                        編集
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={update.isPending}
                        onClick={() => {
                          toggleActive(category);
                        }}
                      >
                        {category.isActive ? "無効にする" : "有効にする"}
                      </Button>
                      {/* 使用中のカテゴリは削除できない(履歴を守るため)。無効化で選択肢から外す */}
                      {eventCount === 0 && (
                        <Button
                          variant="danger"
                          onClick={() => {
                            setDeleting(category);
                          }}
                        >
                          削除
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CategoryFormModal
        key={editing?.id ?? "none"}
        open={editing !== null}
        category={editing ?? undefined}
        onClose={() => {
          setEditing(null);
        }}
      />
      <DeleteCategoryDialog
        category={deleting}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </>
  );
}
