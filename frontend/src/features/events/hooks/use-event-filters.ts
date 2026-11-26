import { EVENT_SORTS } from "@template/shared";
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";

import { DEFAULT_EVENT_FILTERS, type EventFilters, type EventSort } from "../api/events.api";

function parseSort(value: string | null): EventSort {
  return EVENT_SORTS.find((sort) => sort === value) ?? DEFAULT_EVENT_FILTERS.sort;
}

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/**
 * P-02 の検索条件を URL のクエリと同期する。
 * 戻るボタンで条件が復元され、`?tag=` のリンクでもそのまま絞り込めるようにするため、状態は URL だけに持つ
 */
export function useEventFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<EventFilters>(
    () => ({
      q: searchParams.get("q") ?? "",
      categoryId: searchParams.get("categoryId") ?? "",
      tag: searchParams.get("tag") ?? "",
      sort: parseSort(searchParams.get("sort")),
      includePast: searchParams.get("includePast") === "true",
      page: parsePage(searchParams.get("page")),
    }),
    [searchParams],
  );

  const setFilters = useCallback(
    (patch: Partial<EventFilters>) => {
      const next: EventFilters = { ...filters, ...patch };
      // 条件を変えたら 1 ページ目へ戻す(2 ページ目以降が存在しなくなることがあるため)
      if (patch.page === undefined) next.page = 1;
      const params = new URLSearchParams();
      if (next.q) params.set("q", next.q);
      if (next.categoryId) params.set("categoryId", next.categoryId);
      if (next.tag) params.set("tag", next.tag);
      if (next.sort !== DEFAULT_EVENT_FILTERS.sort) params.set("sort", next.sort);
      if (next.includePast) params.set("includePast", "true");
      if (next.page > 1) params.set("page", String(next.page));
      setSearchParams(params);
    },
    [filters, setSearchParams],
  );

  return { filters, setFilters };
}
