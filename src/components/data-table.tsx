"use client";

import { useMemo, useState, useTransition, type Key, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FilterBar from "@/components/filter-bar";
import IconsByName from "@/components/iconsByName";
import StatusPanel from "@/components/status-panel";

export type DataTableColumn<Row> = {
  id: string;
  header: ReactNode;
  render: (row: Row) => ReactNode;
  className?: string;
  sortLabel?: string;
  sortValue?: (row: Row) => string | number | null;
};

type DataTableProps<Row> = {
  rows: Row[];
  columns: DataTableColumn<Row>[];
  getRowId: (row: Row) => Key;
  getSearchText?: (row: Row) => string;
  searchId?: string;
  searchPlaceholder?: string;
  filters?: ReactNode;
  /**
   * Changes whenever the filters applied outside the table change. The table
   * returns to the first page when this value changes.
   */
  resetPageKey?: string;
  pageSize?: number;
  toolbarActions?: ReactNode;
  onRefresh?: () => void | Promise<void>;
  actionsHeader?: ReactNode;
  renderActions?: (row: Row) => ReactNode;
  loading?: boolean;
  error?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: string;
  noResultsTitle?: string;
};

const tableClassName = "w-full min-w-[40rem] border-collapse text-left text-sm";
const headerCellClassName =
  "border-b border-(--border) px-5 py-3 text-[0.8125rem] font-semibold text-(--muted)";
const bodyCellClassName =
  "border-b border-(--border) px-5 py-3.5 align-middle text-(--foreground)";

export default function DataTable<Row>({
  rows,
  columns,
  getRowId,
  getSearchText,
  searchId = "data-table-search",
  searchPlaceholder = "Buscar...",
  filters,
  resetPageKey,
  pageSize,
  toolbarActions,
  onRefresh,
  actionsHeader = "Acciones",
  renderActions,
  loading = false,
  error,
  emptyTitle = "No hay registros para mostrar.",
  emptyDescription,
  emptyIcon = "file-clock",
  noResultsTitle = "No se encontraron resultados.",
}: DataTableProps<Row>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [lastResetKey, setLastResetKey] = useState(resetPageKey);
  const [sortState, setSortState] = useState<{
    columnId: string;
    direction: "asc" | "desc";
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // React's recommended pattern for resetting derived state when props change.
  if (resetPageKey !== lastResetKey) {
    setLastResetKey(resetPageKey);
    setPage(0);
  }

  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term || !getSearchText) return rows;
    return rows.filter((row) => getSearchText(row).toLocaleLowerCase().includes(term));
  }, [getSearchText, rows, search]);

  const sortedRows = useMemo(() => {
    if (!sortState) return filteredRows;
    const column = columns.find((item) => item.id === sortState.columnId);
    if (!column?.sortValue) return filteredRows;

    return [...filteredRows].sort((left, right) => {
      const leftValue = column.sortValue?.(left) ?? null;
      const rightValue = column.sortValue?.(right) ?? null;
      if (leftValue === null) return rightValue === null ? 0 : 1;
      if (rightValue === null) return -1;

      const comparison =
        typeof leftValue === "number" && typeof rightValue === "number"
          ? leftValue - rightValue
          : String(leftValue).localeCompare(String(rightValue), "es", {
              numeric: true,
              sensitivity: "base",
            });
      return sortState.direction === "asc" ? comparison : -comparison;
    });
  }, [columns, filteredRows, sortState]);

  const changeSort = (columnId: string) => {
    setSortState((current) =>
      current?.columnId === columnId
        ? { columnId, direction: current.direction === "asc" ? "desc" : "asc" }
        : { columnId, direction: "asc" },
    );
    setPage(0);
  };

  const renderColumnHeader = (column: DataTableColumn<Row>) => {
    if (!column.sortValue) return column.header;

    const isActive = sortState?.columnId === column.id;
    const nextDirection =
      isActive && sortState.direction === "asc" ? "descendente" : "ascendente";
    const icon =
      isActive && sortState.direction === "asc"
        ? "arrow-up"
        : isActive
          ? "arrow-down"
          : "arrow-up-down";

    return (
      <button
        type="button"
        onClick={() => changeSort(column.id)}
        aria-label={`Ordenar por ${column.sortLabel ?? column.id}, ${nextDirection}`}
        className="inline-flex items-center gap-1.5 text-left hover:text-(--color-primary)"
      >
        <span>{column.header}</span>
        <IconsByName
          name={icon}
          size={14}
          className={isActive ? "text-(--color-tertiary)" : "text-(--muted)"}
          aria-hidden="true"
        />
      </button>
    );
  };

  const refreshTable = () => {
    if (onRefresh) {
      void (async () => {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      })();
      return;
    }

    startTransition(() => router.refresh());
  };

  const tableActions = (
    <>
      {toolbarActions}
      <ButtonsHub
        variant="secondary"
        icon="refresh-cw"
        onClick={refreshTable}
        disabled={loading || refreshing || isPending}
        ariaLabel={refreshing || isPending ? "Actualizando tabla" : "Actualizar tabla"}
        title={refreshing || isPending ? "Actualizando…" : "Actualizar"}
      >
        {refreshing || isPending ? "Actualizando…" : "Actualizar"}
      </ButtonsHub>
    </>
  );

  const isPaginated = typeof pageSize === "number" && pageSize > 0;
  const pageCount = isPaginated ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
  // `page` is clamped so a filter that shrinks the result set never leaves us empty.
  const currentPage = Math.min(page, pageCount - 1);
  const startIndex = isPaginated ? currentPage * pageSize : 0;
  const visibleRows = isPaginated
    ? sortedRows.slice(startIndex, startIndex + pageSize)
    : sortedRows;
  const rangeStart = sortedRows.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = isPaginated
    ? Math.min(startIndex + pageSize, sortedRows.length)
    : sortedRows.length;
  const showPagination = isPaginated && sortedRows.length > pageSize;
  const showFooter = isPaginated && sortedRows.length > 0;

  return (
    <div>
      <div className="px-4 pt-4 sm:px-5">
        <FilterBar
          searchId={searchId}
          searchValue={search}
          onSearchChange={
            getSearchText
              ? (value) => {
                  setSearch(value);
                  setPage(0);
                }
              : undefined
          }
          searchPlaceholder={searchPlaceholder}
          filters={filters}
          actions={tableActions}
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <StatusPanel icon="file-clock" title="Cargando registros…" />
        ) : error ? (
          <StatusPanel
            tone="error"
            icon="file-clock"
            title="No se pudieron cargar los registros"
            description={error}
          />
        ) : filteredRows.length === 0 ? (
          <StatusPanel
            icon={emptyIcon}
            title={search ? noResultsTitle : emptyTitle}
            description={search ? "Prueba con otro nombre, correo o cargo." : emptyDescription}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto sm:block">
              <table className={tableClassName}>
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column.id}
                        scope="col"
                        aria-sort={
                          !column.sortValue || sortState?.columnId !== column.id
                            ? undefined
                            : sortState.direction === "asc"
                              ? "ascending"
                              : "descending"
                        }
                        className={`${headerCellClassName} ${column.className ?? ""}`}
                      >
                        {renderColumnHeader(column)}
                      </th>
                    ))}
                    {renderActions && (
                      <th scope="col" className={`${headerCellClassName} text-right`}>
                        {actionsHeader}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr
                      key={getRowId(row)}
                      className="border-b border-(--border) transition-colors last:border-0 hover:bg-(--surface-muted)"
                    >
                      {columns.map((column) => (
                        <td key={column.id} className={`${bodyCellClassName} ${column.className ?? ""}`}>
                          {column.render(row)}
                        </td>
                      ))}
                      {renderActions && (
                        <td className={`${bodyCellClassName} text-right`}>
                          <div className="inline-flex items-center justify-end gap-2">{renderActions(row)}</div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-(--border) sm:hidden">
              {visibleRows.map((row) => (
                <div key={getRowId(row)} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 text-sm">{columns[0]?.render(row)}</div>
                    {renderActions && <div className="shrink-0">{renderActions(row)}</div>}
                  </div>
                  {columns.length > 1 && (
                    <dl className="mt-2.5 grid gap-1.5 text-sm">
                      {columns.slice(1).map((column) => (
                        <div key={column.id} className="flex items-baseline justify-between gap-3">
                          <dt className="shrink-0 text-xs font-medium text-(--muted)">
                            {renderColumnHeader(column)}
                          </dt>
                          <dd className="min-w-0 break-words text-right">{column.render(row)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && !error && showFooter && (
        <div className="flex flex-col gap-2 border-t border-(--border) px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-sm text-(--muted)" aria-live="polite">
            {showPagination
              ? `Mostrando ${rangeStart}–${rangeEnd} de ${sortedRows.length}`
              : sortedRows.length === 1
                ? "1 resultado"
                : `${sortedRows.length} resultados`}
          </p>
          {showPagination && (
            <div className="flex items-center gap-1.5">
              <ButtonsHub
                variant="secondary"
                icon="chevron-left"
                ariaLabel="Página anterior"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              />
              <span className="px-2 text-sm font-medium text-(--muted)">
                Página {currentPage + 1} de {pageCount}
              </span>
              <ButtonsHub
                variant="secondary"
                icon="chevron-right"
                ariaLabel="Página siguiente"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(currentPage + 1)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
