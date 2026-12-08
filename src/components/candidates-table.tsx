"use client";

import DataTable, { type DataTableColumn } from "@/components/data-table";
import AvailabilityPill, { Pill } from "@/components/availability-pill";
import ButtonsHub from "@/components/buttons-hub";
import type { CandidateListItem } from "@/lib/db/candidates";
import type { ReactNode } from "react";

export type CandidateColumnKey =
  | "name"
  | "email"
  | "cargos"
  | "disponibilidad"
  | "referido_por"
  | "hoja_de_vida";

export type CandidateColumn = {
  key: CandidateColumnKey;
  label: string;
};

type CandidatesTableProps = {
  candidates: CandidateListItem[];
  columns: CandidateColumn[];
  searchId: string;
  emptyMessage?: string;
  emptyDescription?: string;
  searchable?: boolean;
};

function getValue(candidate: CandidateListItem, key: CandidateColumnKey): ReactNode {
  switch (key) {
    case "name":
      return (
        <span className="font-medium">
          {candidate.nombres} {candidate.apellidos}
        </span>
      );
    case "email":
      return <span className="text-(--muted)">{candidate.email}</span>;
    case "cargos":
      return candidate.cargos || <span className="text-(--muted)">—</span>;
    case "disponibilidad":
      return <AvailabilityPill value={candidate.disponibilidad} />;
    case "referido_por":
      return candidate.referido_por || <span className="text-(--muted)">—</span>;
    case "hoja_de_vida":
      return candidate.has_cv === 1
        ? <Pill tone="success">Adjunta</Pill>
        : <span className="text-(--muted)">Sin adjuntar</span>;
  }
}

export default function CandidatesTable({
  candidates,
  columns,
  searchId,
  emptyMessage = "No hay aspirantes para mostrar.",
  emptyDescription = "Los registros visibles dependen de tu rol y de las asignaciones disponibles.",
  searchable = true,
}: CandidatesTableProps) {
  const tableColumns: DataTableColumn<CandidateListItem>[] = columns.map((column) => ({
    id: column.key,
    header: column.label,
    render: (candidate) => getValue(candidate, column.key),
  }));

  return (
    <DataTable
      rows={candidates}
      columns={tableColumns}
      getRowId={(candidate) => candidate.id}
      getSearchText={searchable ? (candidate) => [
          candidate.nombres,
          candidate.apellidos,
          candidate.email,
          candidate.cargos,
          candidate.disponibilidad ?? "",
          candidate.referido_por ?? "",
        ].join(" ") : undefined}
      searchId={searchId}
      searchPlaceholder="Buscar aspirante…"
      emptyTitle={emptyMessage}
      emptyDescription={emptyDescription}
      emptyIcon="book-user"
      noResultsTitle="No se encontraron aspirantes con esa búsqueda."
      actionsHeader="Ficha"
      renderActions={(candidate) => (
        <ButtonsHub
          href={`/candidatos/${candidate.id}`}
          variant="ghost"
          icon="eye"
          ariaLabel={`Ver ficha de ${candidate.nombres} ${candidate.apellidos}`}
          title="Ver ficha"
        />
      )}
    />
  );
}
