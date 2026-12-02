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
      <div className="relative">
        <select
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full appearance-none rounded-lg border border-line bg-surface py-2 pr-10 pl-3 text-sm"
          {...props}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted"
        >
          <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && (
        <div id={`${id}-error`}>
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
