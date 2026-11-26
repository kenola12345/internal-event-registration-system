import type { CategoryWithUsage } from "@template/shared";

import { apiFetch } from "@/lib/api-client";

/** C1 カテゴリ一覧。includeInactive は ADMIN のみ有効(MEMBER が付けても無視される) */
export const fetchCategories = (includeInactive: boolean): Promise<CategoryWithUsage[]> =>
  apiFetch<CategoryWithUsage[]>(`/categories${includeInactive ? "?includeInactive=true" : ""}`);
