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
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
        {onSearchChange && (
          <div className="w-full min-w-0 lg:w-64 lg:shrink-0">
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
        {filters && <div className="min-w-0">{filters}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
