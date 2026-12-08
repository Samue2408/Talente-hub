import ButtonsHub from "@/components/buttons-hub";
import CandidatesTable, { type CandidateColumn } from "@/components/candidates-table";
import MetricCard from "@/components/metric-card";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import type { CandidateListItem } from "@/lib/db/candidates";
import type { UserRole } from "@/lib/users/users.service";

type DashboardViewProps = {
  displayName?: string;
  role: UserRole;
  candidateCount: number;
  recentCandidates: CandidateListItem[];
};

const recentColumns: CandidateColumn[] = [
  { key: "name", label: "Aspirante" },
  { key: "disponibilidad", label: "Disponibilidad" },
  { key: "cargos", label: "Cargos" },
  { key: "hoja_de_vida", label: "Hoja de vida" },
];

export default function DashboardView({
  displayName,
  role,
  candidateCount,
  recentCandidates,
}: DashboardViewProps) {
  const isSuperAdmin = role === "SUPERADMIN";

  return (
    <PageContainer>
      <PageHeader
        title={displayName ? `Hola, ${displayName}` : "Resumen"}
        description={isSuperAdmin ? "Actividad reciente del equipo." : "Actividad reciente de tus aspirantes."}
        actions={
          <ButtonsHub href="/candidatos" variant="secondary" icon="book-user">
            Ver aspirantes
          </ButtonsHub>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
        <MetricCard
          title={isSuperAdmin ? "Aspirantes del equipo" : "Tus aspirantes"}
          value={String(candidateCount)}
          description="Perfiles que puedes consultar"
          icon="users"
          tone="primary"
        />

        <SurfaceCard
          title="Registros recientes"
          description="Los últimos aspirantes registrados que puedes consultar."
          padded={false}
        >
          <CandidatesTable
            searchId="dashboard-candidate-search"
            columns={recentColumns}
            candidates={recentCandidates}
            searchable={false}
            emptyMessage="Aún no hay aspirantes registrados."
            emptyDescription="Los aspirantes que puedas consultar aparecerán aquí en cuanto se registren."
          />
        </SurfaceCard>
      </div>
    </PageContainer>
  );
}
