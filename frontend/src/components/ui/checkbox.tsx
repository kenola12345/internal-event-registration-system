import type { InputHTMLAttributes } from "react";

import { ErrorMessage } from "./error-message";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  id: string;
  label: string;
  error?: string | undefined;
};

/** Checkbox + label + error。FormField と同じ作法 */
export function Checkbox({ id, label, error, ...props }: CheckboxProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error !== undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="size-4 accent-brand-600"
          {...props}
        />
        <label htmlFor={id} className="text-sm">
          {label}
        </label>
      </div>
      {error && (
        <div id={`${id}-error`}>
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
