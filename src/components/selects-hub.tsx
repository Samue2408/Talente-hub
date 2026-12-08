import type { SelectHTMLAttributes } from "react";

export type SelectHubOption = {
  value: string;
  label: string;
};

type SelectHubProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
  id: string;
  label: string;
  options: SelectHubOption[];
  placeholder?: string;
  error?: string;
  helpText?: string;
};

const labelClassName = "ui-field-label";
const selectClassName = "ui-field-control min-h-12 text-sm";

export default function SelectsHub({
  id,
  label,
  name,
  options,
  placeholder = "Selecciona una opción",
  error,
  helpText,
  multiple = false,
  size,
  "aria-describedby": describedBy,
  ...selectProps
}: SelectHubProps) {
  const helpId = `${id}-help`;
  const ariaDescribedBy = [describedBy, helpText ? helpId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <select
        {...selectProps}
        id={id}
        name={name ?? id}
        multiple={multiple}
        size={size ?? (multiple ? 4 : undefined)}
        aria-invalid={Boolean(error)}
        aria-describedby={ariaDescribedBy}
        className={`${selectClassName} ${multiple ? "min-h-32" : ""} ${error ? "border-(--color-danger)" : ""}`}
      >
        {!multiple && <option value="">{placeholder}</option>}
        {options.length === 0 && (
          <option value="" disabled>
            No hay opciones disponibles
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {helpText && <p id={helpId} className="mt-1.5 text-xs text-(--muted)">{helpText}</p>}
      {error && <p className="mt-1.5 text-xs text-(--color-danger)">{error}</p>}
    </div>
  );
}
