import ButtonsHub from "@/components/buttons-hub";
import CandidatesTable, { type CandidateColumn } from "@/components/candidates-table";
import MetricCard from "@/components/metric-card";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import type {
  CandidateDashboardMetrics,
  CandidateListItem,
} from "@/lib/db/candidates";

type DashboardViewProps =
  | {
      displayName?: string;
      role: "SUPERADMIN";
      candidateCount: number;
      recentCandidates: CandidateListItem[];
    }
  | {
      displayName?: string;
      role: "PSICOLOGA";
      metrics: CandidateDashboardMetrics;
      recentCandidates: CandidateListItem[];
    };

const recentColumns: CandidateColumn[] = [
  { key: "name", label: "Aspirante" },
  { key: "disponibilidad", label: "Disponibilidad" },
  { key: "cargos", label: "Cargos" },
  { key: "hoja_de_vida", label: "Hoja de vida" },
];

export default function DashboardView(props: DashboardViewProps) {
  const recentSection = (
    <SurfaceCard
      title="Registros recientes"
      description="Los últimos aspirantes registrados que puedes consultar."
      padded={false}
    >
      <CandidatesTable
        searchId="dashboard-candidate-search"
        columns={recentColumns}
        candidates={props.recentCandidates}
        searchable={false}
        emptyMessage="Aún no hay aspirantes registrados."
        emptyDescription="Los aspirantes que puedas consultar aparecerán aquí en cuanto se registren."
      />
    </SurfaceCard>
  );
  return (
    <PageContainer>
      <PageHeader
        title={props.displayName ? `Hola, ${props.displayName}` : "Resumen"}
        description={props.role === "SUPERADMIN" ? "Actividad reciente del equipo." : "Actividad reciente de tus aspirantes."}
        actions={
          <ButtonsHub href="/candidatos" variant="secondary" icon="book-user">
            Ver aspirantes
          </ButtonsHub>
        }
      />

      {props.role === "SUPERADMIN" ? (
        <div className="grid gap-5 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
          <MetricCard
            title="Aspirantes del equipo"
            value={String(props.candidateCount)}
            description="Perfiles que puedes consultar"
            icon="users"
            tone="primary"
          />
          {recentSection}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              title="Total aspirantes"
              value={String(props.metrics.total)}
              description="Perfiles asignados a tu cuenta"
              icon="users"
              tone="primary"
            />
            <MetricCard
              title="Disponibles ahora"
              value={String(props.metrics.availableImmediately)}
              description="Disponibles inmediatamente"
              icon="user-round-check"
              tone="secondary"
            />
            <MetricCard
              title="Pendientes de actualización"
              value={String(props.metrics.pendingUpdate)}
              description="Sin cambios registrados en más de 12 meses"
              icon="file-clock"
              tone="warning"
            />
          </div>
          {recentSection}
        </>
      )}
    </PageContainer>
  );
}
