import { useQuery } from "@tanstack/react-query";

import { fetchCategories } from "./categories.api";

export const categoryKeys = {
  all: ["categories"] as const,
  list: (includeInactive: boolean) => ["categories", "list", { includeInactive }] as const,
};

/** カテゴリ一覧。P-02・P-04・P-05 の選択肢(有効のみ)と P-09 の一覧(includeInactive)で使う */
export function useCategories({ includeInactive = false }: { includeInactive?: boolean } = {}) {
  return useQuery({
    queryKey: categoryKeys.list(includeInactive),
    queryFn: () => fetchCategories(includeInactive),
  });
}
