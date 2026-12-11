"use client";

export type TableFilterOption = {
  value: string;
  label: string;
};

type TableFilterSelectProps = {
  id: string;
  label: string;
  allLabel: string;
  value: string;
  options: TableFilterOption[];
  onChange: (value: string) => void;
  fullWidth?: boolean;
};

export default function TableFilterSelect({
  id,
  label,
  allLabel,
  value,
  options,
  onChange,
  fullWidth = false,
}: TableFilterSelectProps) {
  return (
    <div className={`min-w-0 ${fullWidth ? "w-full" : "w-full sm:w-auto"}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={options.length === 0}
        className={`ui-field-control mt-0 w-full min-w-0 disabled:cursor-not-allowed disabled:opacity-55 ${
          fullWidth ? "" : "sm:w-auto"
        }`}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
