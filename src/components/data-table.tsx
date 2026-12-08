"use client";

import { useMemo, useState, type Key, type ReactNode } from "react";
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
  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term || !getSearchText) return rows;
    return rows.filter((row) => getSearchText(row).toLocaleLowerCase().includes(term));
  }, [getSearchText, rows, search]);

  const hasToolbar = Boolean(getSearchText || filters || toolbarActions);

  return (
    <div>
      {hasToolbar && (
        <div className="px-4 pt-4 sm:px-5">
          <FilterBar
            searchId={searchId}
            searchValue={search}
            onSearchChange={getSearchText ? setSearch : undefined}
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
          <div className="overflow-x-auto">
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
                {filteredRows.map((row) => (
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
        )}
      </div>
    </div>
  );
}
