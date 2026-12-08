import { requirePageAuth } from "@/lib/auth/auth";
import { countCandidates, listCandidates } from "@/lib/db/candidates";
import DashboardView from "./dashboard-view";

export default async function Dashboard() {
  const auth = await requirePageAuth();
  const [candidateCount, recentCandidates] = await Promise.all([
    countCandidates(auth),
    listCandidates(auth, 5),
  ]);

  return (
    <DashboardView
      displayName={auth.user.nombres.split(" ")[0]}
      role={auth.user.role}
      candidateCount={candidateCount}
      recentCandidates={recentCandidates}
    />
  );
}
