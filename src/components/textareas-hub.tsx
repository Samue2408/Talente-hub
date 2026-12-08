import type { TextareaHTMLAttributes } from "react";

type TextareasHubProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  id: string;
  label: string;
  error?: string;
};

const labelClassName = "ui-field-label";
const textareaClassName = "ui-field-control min-h-28 resize-y text-sm";

export default function TextareasHub({ id, label, name, error, ...textareaProps }: TextareasHubProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <textarea
        {...textareaProps}
        id={id}
        name={name ?? id}
        aria-invalid={Boolean(error)}
        className={`${textareaClassName} ${error ? "border-(--color-danger)" : ""}`}
      />
      {error && <p className="mt-1.5 text-xs text-(--color-danger)">{error}</p>}
    </div>
  );
}
