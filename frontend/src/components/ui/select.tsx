import type { SelectHTMLAttributes } from "react";

import { ErrorMessage } from "./error-message";

export type SelectOption = { value: string; label: string };

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  options: SelectOption[];
  /** 先頭の未選択行の文言(例: 「すべて」「選択してください」)。省略すると出さない */
  placeholder?: string;
  error?: string | undefined;
};

/** Label + select + error。FormField と同じ作法 */
export function Select({ id, label, options, placeholder, error, ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <div id={`${id}-error`}>
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
