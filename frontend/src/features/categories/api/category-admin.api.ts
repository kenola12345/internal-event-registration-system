import type { Category, CreateCategoryInput, UpdateCategoryInput } from "@template/shared";

import { apiFetch, jsonBody } from "@/lib/api-client";

/** C2 カテゴリ追加 */
export const createCategory = (input: CreateCategoryInput): Promise<Category> =>
  apiFetch<Category>("/categories", { method: "POST", ...jsonBody(input) });

/** C3 カテゴリ編集(名前・表示順・有効/無効) */
export const updateCategory = (categoryId: string, input: UpdateCategoryInput): Promise<Category> =>
  apiFetch<Category>(`/categories/${categoryId}`, { method: "PATCH", ...jsonBody(input) });

/** C4 カテゴリ削除(使用件数 0 のときだけ成功する) */
export async function deleteCategory(categoryId: string): Promise<void> {
  await apiFetch<undefined>(`/categories/${categoryId}`, { method: "DELETE" });
}
