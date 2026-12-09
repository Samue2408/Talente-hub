"use client";

import { useMemo, useState, type Key, type ReactNode } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FilterBar from "@/components/filter-bar";
import StatusPanel from "@/components/status-panel";

export type DataTableColumn<Row> = {
  id: string;
  header: ReactNode;
  render: (row: Row) => ReactNode;
  className?: string;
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

  const isPaginated = typeof pageSize === "number" && pageSize > 0;
  const pageCount = isPaginated ? Math.max(1, Math.ceil(filteredRows.length / pageSize)) : 1;
  // `page` is clamped so a filter that shrinks the result set never leaves us empty.
  const currentPage = Math.min(page, pageCount - 1);
  const startIndex = isPaginated ? currentPage * pageSize : 0;
  const visibleRows = isPaginated
    ? filteredRows.slice(startIndex, startIndex + pageSize)
    : filteredRows;
  const rangeStart = filteredRows.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = isPaginated
    ? Math.min(startIndex + pageSize, filteredRows.length)
    : filteredRows.length;
  const showPagination = isPaginated && filteredRows.length > pageSize;
  const showFooter = isPaginated && filteredRows.length > 0;

  const hasToolbar = Boolean(getSearchText || filters || toolbarActions);

  return (
    <div>
      {hasToolbar && (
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
            actions={toolbarActions}
          />
        </div>
      )}

      <div className={hasToolbar ? "mt-4" : ""}>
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
                      <th key={column.id} scope="col" className={`${headerCellClassName} ${column.className ?? ""}`}>
                        {column.header}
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
                          <dt className="shrink-0 text-xs font-medium text-(--muted)">{column.header}</dt>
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
              ? `Mostrando ${rangeStart}–${rangeEnd} de ${filteredRows.length}`
              : filteredRows.length === 1
                ? "1 resultado"
                : `${filteredRows.length} resultados`}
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
