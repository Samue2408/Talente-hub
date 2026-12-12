import { requirePageAuth } from "@/lib/auth/auth";
import { listActivePsychologistRecipients } from "@/lib/users/users.service";
import NotificationCenter from "./notification-center";

export default async function NotificationsPage() {
  const auth = await requirePageAuth();
  const isSuperAdmin = auth.user.role === "SUPERADMIN";
  const recipients = isSuperAdmin ? await listActivePsychologistRecipients() : [];

  return (
    <NotificationCenter
      isSuperAdmin={isSuperAdmin}
      recipients={recipients}
    />
  );
}
