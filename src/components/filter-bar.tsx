import type { ReactNode } from "react";
import InputsHub from "@/components/inputs-hub";

type FilterBarProps = {
  searchId: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
};

export default function FilterBar({
  searchId,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  filters,
  actions,
}: FilterBarProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {onSearchChange && (
          <div className="w-full min-w-0 max-w-md">
            <InputsHub
              icon="search"
              id={searchId}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </div>
        )}
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
      {filters && <div className="min-w-0">{filters}</div>}
    </div>
  );
}
