import { Link } from "react-router";

import { useCategories } from "@/features/categories/api/category-queries";
import { EventList } from "@/features/events/components/event-list";
import { EventSearchForm } from "@/features/events/components/event-search-form";
import { useEventFilters } from "@/features/events/hooks/use-event-filters";

/** P-02 イベント一覧。検索条件は URL のクエリが唯一の状態 */
export function EventsPage() {
  const { filters, setFilters } = useEventFilters();
  const categories = useCategories();

  // 取得に失敗してもカテゴリ以外の検索はできるよう、選択肢が空になるだけにする
  const categoryOptions = (categories.data ?? [])
    .filter((category) => category.isActive)
    .map((category) => ({ value: category.id, label: category.name }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">イベント一覧</h2>
        <Link
          to="/events/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700"
        >
          新規作成
        </Link>
      </div>
      <EventSearchForm filters={filters} onChange={setFilters} categoryOptions={categoryOptions} />
      <EventList
        filters={filters}
        onPageChange={(page) => {
          setFilters({ page });
        }}
      />
    </div>
  );
}
