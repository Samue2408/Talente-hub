"use client";

import { useMemo, useState, type ReactNode } from "react";
import DataTable, { type DataTableColumn } from "@/components/data-table";
import AvailabilityPill, { Pill } from "@/components/availability-pill";
import ButtonsHub from "@/components/buttons-hub";
import TableFilterSelect from "@/components/table-filter-select";
import type { CandidateListItem } from "@/lib/db/candidates";
import { getAge } from "@/lib/date";

export type CandidateColumnKey =
  | "name"
  | "edad"
  | "cargos"
  | "profesiones"
  | "disponibilidad"
  | "referido_por"
  | "propietaria"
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
  showOwnerFilter?: boolean;
};

const PAGE_SIZE = 10;

function getSortValue(candidate: CandidateListItem, key: CandidateColumnKey): string | number | null {
  switch (key) {
    case "name":
      return `${candidate.nombres} ${candidate.apellidos}`;
    case "edad":
      return getAge(candidate.fecha_nacimiento);
    case "cargos":
      return candidate.cargos;
    case "profesiones":
      return `${candidate.profesiones.join(" ")} ${candidate.profesion_manual ?? ""}`.trim();
    case "disponibilidad":
      return candidate.disponibilidad;
    case "referido_por":
      return candidate.referido_por;
    case "propietaria":
      return candidate.propietario_nombre ?? "Sin asignar";
    case "hoja_de_vida":
      return candidate.has_cv;
  }
}

function getValue(candidate: CandidateListItem, key: CandidateColumnKey): ReactNode {
  switch (key) {
    case "name":
      return (
        <span className="font-medium">
          {candidate.nombres} {candidate.apellidos}
        </span>
      );
    case "edad": {
      const age = getAge(candidate.fecha_nacimiento);
      return age === null
        ? <span className="text-(--muted)">—</span>
        : `${age} ${age === 1 ? "año" : "años"}`;
    }
    case "cargos":
      return candidate.cargos || <span className="text-(--muted)">—</span>;
    case "profesiones":
      return candidate.profesiones.length > 0 || candidate.profesion_manual ? (
        <span>
          {[...candidate.profesiones, candidate.profesion_manual].filter(Boolean).join(", ")}
          {candidate.profesion_manual && (
            <span className="ml-1 text-xs text-(--muted)">(declarada)</span>
          )}
        </span>
      ) : <span className="text-(--muted)">—</span>;
    case "disponibilidad":
      return <AvailabilityPill value={candidate.disponibilidad} />;
    case "referido_por":
      return candidate.referido_por || <span className="text-(--muted)">—</span>;
    case "propietaria":
      return candidate.propietario_nombre ? (
        candidate.propietario_nombre
      ) : (
        <span className="text-(--muted)">Sin asignar</span>
      );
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
  showOwnerFilter = false,
}: CandidatesTableProps) {
  const [availability, setAvailability] = useState("");
  const [cargo, setCargo] = useState("");
  const [profession, setProfession] = useState("");
  const [gender, setGender] = useState("");
  const [owner, setOwner] = useState("");
  const [cv, setCv] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const availabilityOptions = useMemo(() => {
    const names = new Set<string>();
    for (const candidate of candidates) {
      if (candidate.disponibilidad) names.add(candidate.disponibilidad);
    }
    return [...names]
      .sort((left, right) => left.localeCompare(right, "es"))
      .map((name) => ({ value: name, label: name }));
  }, [candidates]);

  const cargoOptions = useMemo(() => {
    const names = new Set<string>();
    for (const candidate of candidates) {
      for (const name of candidate.cargos.split(", ")) {
        if (name) names.add(name);
      }
    }
    return [...names]
      .sort((left, right) => left.localeCompare(right, "es"))
      .map((name) => ({ value: name, label: name }));
  }, [candidates]);

  const professionOptions = useMemo(() => {
    const names = new Set<string>();
    for (const candidate of candidates) {
      for (const name of candidate.profesiones) names.add(name);
      if (candidate.profesion_manual) names.add(candidate.profesion_manual);
    }
    return [...names]
      .sort((left, right) => left.localeCompare(right, "es"))
      .map((name) => ({ value: name, label: name }));
  }, [candidates]);

  const genderOptions = useMemo(() => {
    const values = new Set<string>();
    for (const candidate of candidates) {
      if (candidate.genero) values.add(candidate.genero);
    }
    return [...values]
      .sort((left, right) => left.localeCompare(right, "es"))
      .map((value) => ({ value, label: value }));
  }, [candidates]);

  const ownerOptions = useMemo(() => {
    const namesById = new Map<string, string>();
    for (const candidate of candidates) {
      if (candidate.propietario_psicologa_fk === null) continue;
      namesById.set(
        String(candidate.propietario_psicologa_fk),
        candidate.propietario_nombre ?? `Psicóloga #${candidate.propietario_psicologa_fk}`,
      );
    }
    return [...namesById.entries()]
      .sort(([, left], [, right]) => left.localeCompare(right, "es"))
      .map(([value, label]) => ({ value, label }));
  }, [candidates]);

  const filteredCandidates = useMemo(
    () =>
      candidates.filter((candidate) => {
        if (availability && candidate.disponibilidad !== availability) return false;
        if (cargo && !candidate.cargos.split(", ").includes(cargo)) return false;
        if (
          profession &&
          !candidate.profesiones.includes(profession) &&
          candidate.profesion_manual !== profession
        ) return false;
        if (gender && candidate.genero !== gender) return false;
        if (owner) {
          if (owner === "unassigned") {
            if (candidate.propietario_psicologa_fk !== null) return false;
          } else if (String(candidate.propietario_psicologa_fk) !== owner) {
            return false;
          }
        }
        if (cv === "yes" && candidate.has_cv !== 1) return false;
        if (cv === "no" && candidate.has_cv === 1) return false;
        return true;
      }),
    [availability, candidates, cargo, cv, gender, owner, profession],
  );

  const activeFilterCount = [availability, cargo, profession, gender, owner, cv].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0;
  const clearFilters = () => {
    setAvailability("");
    setCargo("");
    setProfession("");
    setGender("");
    setOwner("");
    setCv("");
  };

  const filters = searchable ? (
    <div
      id={`${searchId}-filters`}
      hidden={!filtersOpen}
      className={`min-w-0 rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-3 sm:p-4 ${
        filtersOpen
          ? "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          : "hidden"
      }`}
    >
      <TableFilterSelect
        id={`${searchId}-availability`}
        label="Filtrar por disponibilidad"
        allLabel="Disponibilidad: todas"
        value={availability}
        options={availabilityOptions}
        onChange={setAvailability}
        fullWidth
      />
      <TableFilterSelect
        id={`${searchId}-cargo`}
        label="Filtrar por cargo"
        allLabel="Cargo: todos"
        value={cargo}
        options={cargoOptions}
        onChange={setCargo}
        fullWidth
      />
      <TableFilterSelect
        id={`${searchId}-profession`}
        label="Filtrar por profesión"
        allLabel="Profesión: todas"
        value={profession}
        options={professionOptions}
        onChange={setProfession}
        fullWidth
      />
      <TableFilterSelect
        id={`${searchId}-gender`}
        label="Filtrar por género"
        allLabel="Género: todos"
        value={gender}
        options={genderOptions}
        onChange={setGender}
        fullWidth
      />
      {showOwnerFilter && (
        <TableFilterSelect
          id={`${searchId}-owner`}
          label="Filtrar por propietaria"
          allLabel="Propietaria: todas"
          value={owner}
          options={[{ value: "unassigned", label: "Sin asignar" }, ...ownerOptions]}
          onChange={setOwner}
          fullWidth
        />
      )}
      <TableFilterSelect
        id={`${searchId}-cv`}
        label="Filtrar por hoja de vida"
        allLabel="Hoja de vida: todas"
        value={cv}
        options={[
          { value: "yes", label: "Con hoja de vida" },
          { value: "no", label: "Sin hoja de vida" },
        ]}
        onChange={setCv}
        fullWidth
      />
      {hasActiveFilters && (
        <ButtonsHub
          variant="ghost"
          onClick={clearFilters}
          className="justify-self-start"
        >
          Limpiar
        </ButtonsHub>
      )}
    </div>
  ) : undefined;
  const filterToggle = searchable ? (
    <ButtonsHub
      variant="secondary"
      icon="list-filter"
      onClick={() => setFiltersOpen((current) => !current)}
      ariaExpanded={filtersOpen}
      ariaControls={`${searchId}-filters`}
    >
      Filtros
      {activeFilterCount > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-(--brand-soft) px-1.5 text-xs text-(--brand-ink)">
          {activeFilterCount}
        </span>
      )}
    </ButtonsHub>
  ) : undefined;

  const tableColumns: DataTableColumn<CandidateListItem>[] = columns.map((column) => ({
    id: column.key,
    header: column.label,
    render: (candidate) => getValue(candidate, column.key),
    sortLabel: column.label,
    sortValue: (candidate) => getSortValue(candidate, column.key),
  }));

  return (
    <DataTable
      rows={filteredCandidates}
      columns={tableColumns}
      getRowId={(candidate) => candidate.id}
      getSearchText={searchable ? (candidate) => [
          candidate.nombres,
          candidate.apellidos,
          candidate.email,
          candidate.cargos,
          candidate.profesiones.join(" "),
          candidate.profesion_manual ?? "",
          candidate.genero ?? "",
          candidate.disponibilidad ?? "",
          candidate.referido_por ?? "",
          candidate.propietario_nombre ?? "",
        ].join(" ") : undefined}
      searchId={searchId}
      searchPlaceholder="Buscar aspirante…"
      filters={filters}
      toolbarActions={filterToggle}
      resetPageKey={`${availability}|${cargo}|${profession}|${gender}|${owner}|${cv}`}
      pageSize={searchable ? PAGE_SIZE : undefined}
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
