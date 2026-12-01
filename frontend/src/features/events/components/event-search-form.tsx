import { useEffect, useRef, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Select, type SelectOption } from "@/components/ui/select";

import type { EventFilters, EventSort } from "../api/events.api";
import { TagInput } from "./tag-input";

type EventSearchFormProps = {
  filters: EventFilters;
  onChange: (patch: Partial<EventFilters>) => void;
  /** 有効なカテゴリ(C1)。取得は app 側で行い props で受け取る(feature を跨がないため) */
  categoryOptions: SelectOption[];
};

const SORT_OPTIONS: SelectOption[] = [
  { value: "startsAt_asc", label: "開催日時が近い順" },
  { value: "startsAt_desc", label: "開催日時が遠い順" },
  { value: "createdAt_desc", label: "作成日時が新しい順" },
  { value: "createdAt_asc", label: "作成日時が古い順" },
];

const KEYWORD_DEBOUNCE_MS = 300;

/** P-02 の検索条件。キーワードだけ 300ms デバウンスし、他は変更ごとに即反映する */
export function EventSearchForm({ filters, onChange, categoryOptions }: EventSearchFormProps) {
  const [draft, setDraft] = useState(filters.q);
  // URL 側の q が外から変わったとき(戻るボタンなど)だけ入力欄を追従させる。自分で反映した値では上書きしない
  const [syncedQ, setSyncedQ] = useState(filters.q);
  if (filters.q !== syncedQ) {
    setSyncedQ(filters.q);
    setDraft(filters.q);
  }

  const timer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );

  function handleKeyword(value: string) {
    setDraft(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setSyncedQ(value);
      onChange({ q: value.trim() });
    }, KEYWORD_DEBOUNCE_MS);
  }

  return (
    <form
      role="search"
      aria-label="イベント検索"
      className="flex animate-fade-in flex-col gap-4 rounded-card border border-line bg-surface p-4"
      onSubmit={(event) => {
        event.preventDefault();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="search-q"
          type="search"
          label="キーワード"
          placeholder="タイトル・説明で検索"
          value={draft}
          onChange={(event) => {
            handleKeyword(event.target.value);
          }}
        />
        <Select
          id="search-category"
          label="カテゴリ"
          placeholder="すべて"
          options={categoryOptions}
          value={filters.categoryId}
          onChange={(event) => {
            onChange({ categoryId: event.target.value });
          }}
        />
        <TagInput
          id="search-tag"
          label="タグ"
          max={1}
          value={filters.tag ? [filters.tag] : []}
          onChange={(tags) => {
            onChange({ tag: tags[0] ?? "" });
          }}
        />
        <Select
          id="search-sort"
          label="並び順"
          options={SORT_OPTIONS}
          value={filters.sort}
          onChange={(event) => {
            onChange({ sort: event.target.value as EventSort });
          }}
        />
      </div>
      <Checkbox
        id="search-include-past"
        label="過去のイベントも表示"
        checked={filters.includePast}
        onChange={(event) => {
          onChange({ includePast: event.target.checked });
        }}
      />
    </form>
  );
}
