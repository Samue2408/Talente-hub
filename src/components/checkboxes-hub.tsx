type CheckboxOption = {
  value: string;
  label: string;
};

type CheckboxesHubProps = {
  id: string;
  label: string;
  name: string;
  options: CheckboxOption[];
  helpText?: string;
  error?: string;
  defaultValues?: string[];
};

export default function CheckboxesHub({
  id,
  label,
  name,
  options,
  helpText,
  error,
  defaultValues = [],
}: CheckboxesHubProps) {
  const helpId = `${id}-help`;

  return (
    <fieldset className="min-w-0" aria-describedby={helpText ? helpId : undefined}>
      <legend className="ui-field-label">{label}</legend>
      <div
        className={`mt-1.5 max-h-44 overflow-y-auto rounded-[var(--control-radius)] border bg-(--surface-muted) p-1.5 ${
          error ? "border-(--color-danger)" : "border-(--border)"
        }`}
      >
        {options.length === 0 ? (
          <p className="px-2 py-2 text-sm text-(--muted)">No hay opciones disponibles.</p>
        ) : (
          <div className="grid gap-0.5 sm:grid-cols-2">
            {options.map((option) => (
              <label
                key={option.value}
                className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-(--surface)"
              >
                <input
                  type="checkbox"
                  name={name}
                  value={option.value}
                  defaultChecked={defaultValues.includes(option.value)}
                  className="size-4 shrink-0 rounded accent-[var(--color-tertiary)]"
                />
                <span className="min-w-0">{option.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
      {helpText && <p id={helpId} className="mt-1.5 text-xs text-(--muted)">{helpText}</p>}
      {error && <p className="mt-1.5 text-xs text-(--color-danger)">{error}</p>}
    </fieldset>
  );
}
