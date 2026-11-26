import { normalizeTag } from "@template/shared";
import { type KeyboardEvent, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";

import { useTagSuggestions } from "../api/event-queries";

type TagInputProps = {
  id: string;
  label: string;
  value: string[];
  onChange: (tags: string[]) => void;
  /** 上限。1 なら検索用(選び直すと置き換え)、2 以上ならフォーム用 */
  max: number;
  disabled?: boolean;
  error?: string | undefined;
};

/** 既存タグのオートコンプリート付き入力。Enter か候補クリックで追加する */
export function TagInput({ id, label, value, onChange, max, disabled, error }: TagInputProps) {
  const [text, setText] = useState("");
  const suggestions = useTagSuggestions(text, max === 1 ? 5 : 10);
  const candidates = (suggestions.data ?? []).filter((tag) => !value.includes(tag.name));

  function add(raw: string) {
    // サーバーと同じ規則で正規化し、「React」と「react」を別タグにしない
    const tag = normalizeTag(raw);
    if (tag === "") return;
    if (max === 1) onChange([tag]);
    else if (!value.includes(tag) && value.length < max) onChange([...value, tag]);
    setText("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // IME 変換の確定 Enter では追加しない
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    add(text);
  }

  const listId = `${id}-suggestions`;
  const showSuggestions = text.trim() !== "" && candidates.length > 0;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label={`${label}(選択中)`}>
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-brand-50 bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700"
            >
              #{tag}
              <button
                type="button"
                disabled={disabled}
                aria-label={`タグ ${tag} を外す`}
                onClick={() => {
                  onChange(value.filter((t) => t !== tag));
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        type="text"
        value={text}
        disabled={disabled || (max > 1 && value.length >= max)}
        autoComplete="off"
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-controls={showSuggestions ? listId : undefined}
        placeholder={max === 1 ? "タグで絞り込む" : "入力して Enter で追加"}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={handleKeyDown}
        className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
      />
      {showSuggestions && (
        <ul id={listId} className="flex flex-wrap gap-1" aria-label="タグの候補">
          {candidates.map((tag) => (
            <li key={tag.name}>
              <Button
                variant="secondary"
                className="px-2 py-0.5 text-xs"
                onClick={() => {
                  add(tag.name);
                }}
              >
                {tag.name}({tag.eventCount})
              </Button>
            </li>
          ))}
        </ul>
      )}
      {max > 1 && (
        <p className="text-xs text-muted">
          {value.length} / {max} 個
        </p>
      )}
      {error && (
        <div id={`${id}-error`}>
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
