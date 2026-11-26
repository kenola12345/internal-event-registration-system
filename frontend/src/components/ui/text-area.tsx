import type { TextareaHTMLAttributes } from "react";

import { ErrorMessage } from "./error-message";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string | undefined;
};

/** Label + textarea + error。FormField と同じ作法(htmlFor, aria-invalid, aria-describedby) */
export function TextArea({ id, label, error, ...props }: TextAreaProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="rounded-lg border border-line bg-surface px-3 py-2 text-sm"
        {...props}
      />
      {error && (
        <div id={`${id}-error`}>
          <ErrorMessage message={error} />
        </div>
      )}
    </div>
  );
}
