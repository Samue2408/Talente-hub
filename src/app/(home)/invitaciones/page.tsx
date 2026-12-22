import { requirePageAuth } from "@/lib/auth/auth";
import { listActivePsychologists } from "@/lib/db/candidates";
import InvitationsAdmin from "./invitations-admin";

export default async function InvitationsPage() {
  const auth = await requirePageAuth();
  const isSuperAdmin = auth.user.role === "SUPERADMIN";
  const psicologas = isSuperAdmin
    ? (await listActivePsychologists()).map((psychologist) => ({
        value: String(psychologist.id),
        label: `${psychologist.nombres} ${psychologist.apellidos}`,
      }))
    : [];

  return <InvitationsAdmin isSuperAdmin={isSuperAdmin} psicologas={psicologas} />;
}
