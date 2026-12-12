import ButtonsHub from "@/components/buttons-hub";
import CandidatesTable, { type CandidateColumn } from "@/components/candidates-table";
import MetricCard from "@/components/metric-card";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import type {
  CandidateAdminDashboardMetrics,
  CandidateDashboardMetrics,
  CandidateListItem,
} from "@/lib/db/candidates";

type DashboardViewProps =
  | {
      displayName?: string;
      role: "SUPERADMIN";
      metrics: CandidateAdminDashboardMetrics;
      expiringInvitations: number;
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
  const headerActions = props.role === "SUPERADMIN" ? (
    <div className="flex flex-wrap items-center gap-2">
      <ButtonsHub href="/candidatos" variant="secondary" icon="book-user">
        Ver aspirantes
      </ButtonsHub>
      <ButtonsHub href="/invitaciones" variant="primary" icon="mail">
        Invitaciones
      </ButtonsHub>
    </div>
  ) : (
    <ButtonsHub href="/candidatos" variant="secondary" icon="book-user">
      Ver aspirantes
    </ButtonsHub>
  );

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
        description={props.role === "SUPERADMIN" ? "Resumen operativo de aspirantes y actividad del equipo." : "Actividad reciente de tus aspirantes."}
        actions={headerActions}
      />

      {props.role === "SUPERADMIN" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
            <MetricCard
              title="Aspirantes del equipo"
              value={String(props.metrics.total)}
              description="Perfiles registrados"
              icon="users"
              tone="primary"
            />
            <MetricCard
              title="Sin asignar"
              value={String(props.metrics.unassigned)}
              description="Aspirantes sin psicóloga propietaria"
              icon="user-round"
              tone="tertiary"
            />
            <MetricCard
              title="Psicólogas activas"
              value={String(props.metrics.psychologistWorkload.length)}
              description="Con distribución de aspirantes"
              icon="user-round-check"
              tone="secondary"
            />
            <MetricCard
              title="Invitaciones por vencer"
              value={String(props.expiringInvitations)}
              description="Activas que vencen en los próximos 7 días"
              icon="file-clock"
              tone={props.expiringInvitations > 0 ? "warning" : "tertiary"}
            />
          </div>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] xl:items-start">
            <SurfaceCard
              title="Aspirantes por psicóloga"
              description="Distribución entre las cuentas activas."
              action={
                <ButtonsHub href="/usuarios" variant="ghost">
                  Ver psicólogas
                </ButtonsHub>
              }
            >
              {props.metrics.psychologistWorkload.length === 0 ? (
                <p className="text-sm text-(--muted)">No hay psicólogas activas.</p>
              ) : (
                <ul className="divide-y divide-(--border)">
                  {props.metrics.psychologistWorkload.map((psychologist) => (
                    <li
                      key={psychologist.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 truncate text-sm font-medium text-(--foreground)">
                        {psychologist.nombre}
                      </span>
                      <span className="shrink-0 tabular-nums text-sm text-(--muted)">
                        {psychologist.candidateCount}{" "}
                        {psychologist.candidateCount === 1 ? "aspirante" : "aspirantes"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SurfaceCard>
            {recentSection}
          </div>
        </>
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
