import { requirePageAuth } from "@/lib/auth/auth";
import {
  countCandidates,
  getCandidateDashboardMetrics,
  listCandidates,
} from "@/lib/db/candidates";
import DashboardView from "./dashboard-view";

export default async function Dashboard() {
  const auth = await requirePageAuth();
  const displayName = auth.user.nombres.split(" ")[0];

  if (auth.user.role === "SUPERADMIN") {
    const [candidateCount, recentCandidates] = await Promise.all([
      countCandidates(auth),
      listCandidates(auth, 5),
    ]);
    return (
      <DashboardView
        displayName={displayName}
        role="SUPERADMIN"
        candidateCount={candidateCount}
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
