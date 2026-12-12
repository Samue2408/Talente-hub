import CandidatesTable, { type CandidateColumn } from "@/components/candidates-table";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TableRefreshButton from "@/components/table-refresh-button";
import { requirePageAuth } from "@/lib/auth/auth";
import { getCandidateCatalogs, listCandidates } from "@/lib/db/candidates";
import CandidateCreateDialog from "./candidate-create-dialog";
import RegistrationInvitationDialog from "./registration-invitation-dialog";

const candidateColumns: CandidateColumn[] = [
  { key: "name", label: "Aspirante" },
  { key: "email", label: "Correo" },
  { key: "profesiones", label: "Profesiones (CUOC)" },
  { key: "cargos", label: "Cargos" },
  { key: "disponibilidad", label: "Disponibilidad" },
  { key: "referido_por", label: "Referido por" },
  { key: "hoja_de_vida", label: "Hoja de vida" },
];

export default async function CandidatesPage() {
  const auth = await requirePageAuth();
  const [candidates, catalogs] = await Promise.all([
    listCandidates(auth),
    getCandidateCatalogs(auth),
  ]);
  const toOptions = (items: { id: number; nombre: string }[]) =>
    items.map(({ id, nombre }) => ({ value: String(id), label: nombre }));
  const columns = candidateColumns.filter(
    ({ key }) => auth.user.role !== "SUPERADMIN" || key !== "referido_por",
  );
  if (auth.user.role === "SUPERADMIN") {
    const cvIndex = columns.findIndex((c) => c.key === "hoja_de_vida");
    columns.splice(cvIndex >= 0 ? cvIndex : columns.length, 0, { key: "propietaria", label: "Propietaria" });
  }

  return (
    <PageContainer>
      <PageHeader
        title="Aspirantes"
        description={auth.user.role === "SUPERADMIN"
          ? "Consulta los perfiles registrados en el equipo."
          : "Consulta los perfiles asignados a tu cuenta."}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CandidateCreateDialog
              nivelesAcademicos={toOptions(catalogs.nivelesAcademicos)}
              disponibilidades={toOptions(catalogs.disponibilidades)}
              cargos={toOptions(catalogs.cargos)}
              tags={toOptions(catalogs.tags)}
              psicologas={catalogs.psicologas.map((psychologist) => ({
                value: String(psychologist.id),
                label: `${psychologist.nombres} ${psychologist.apellidos}`,
              }))}
              canAssignOwner={auth.user.role === "SUPERADMIN"}
            />
            <RegistrationInvitationDialog
              canAssignOwner={auth.user.role === "SUPERADMIN"}
              psicologas={catalogs.psicologas.map((psychologist) => ({
                value: String(psychologist.id),
                label: `${psychologist.nombres} ${psychologist.apellidos}`,
              }))}
            />
          </div>
        }
      />

      <SurfaceCard
        title="Listado de aspirantes"
        description={
          candidates.length === 1
            ? "1 perfil visible para tu cuenta."
            : `${candidates.length} perfiles visibles para tu cuenta.`
        }
        action={<TableRefreshButton />}
        padded={false}
      >
        <CandidatesTable
          searchId="candidate-list-search"
          columns={columns}
          candidates={candidates}
          showOwnerFilter={auth.user.role === "SUPERADMIN"}
          emptyMessage="Todavía no hay aspirantes."
          emptyDescription="Usa «Nuevo aspirante» para registrar el primero; aparecerá en este listado."
        />
      </SurfaceCard>
    </PageContainer>
  );
}
