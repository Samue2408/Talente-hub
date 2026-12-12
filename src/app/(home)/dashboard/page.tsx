import { requirePageAuth } from "@/lib/auth/auth";
import {
  getCandidateAdminDashboardMetrics,
  getCandidateDashboardMetrics,
  listCandidates,
} from "@/lib/db/candidates";
import { countExpiringAdminInvitations } from "@/lib/db/invitations";
import DashboardView from "./dashboard-view";

export default async function Dashboard() {
  const auth = await requirePageAuth();
  const displayName = auth.user.nombres.split(" ")[0];

  if (auth.user.role === "SUPERADMIN") {
    const [metrics, recentCandidates, expiringInvitations] = await Promise.all([
      getCandidateAdminDashboardMetrics(auth),
      listCandidates(auth, 5),
      countExpiringAdminInvitations(auth),
    ]);
    return (
      <DashboardView
        displayName={displayName}
        role="SUPERADMIN"
        metrics={metrics}
        expiringInvitations={expiringInvitations}
        recentCandidates={recentCandidates}
      />
    );
  }

  const [metrics, recentCandidates] = await Promise.all([
    getCandidateDashboardMetrics(auth),
    listCandidates(auth, 5),
  ]);
  return (
    <DashboardView
      displayName={displayName}
      role="PSICOLOGA"
      metrics={metrics}
      recentCandidates={recentCandidates}
    />
  );
}
