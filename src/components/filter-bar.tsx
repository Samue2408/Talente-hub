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
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-end">
        {onSearchChange && (
          <div className="w-full min-w-0 sm:max-w-sm">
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
        {filters}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
