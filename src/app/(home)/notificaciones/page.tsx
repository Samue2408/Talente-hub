import { requirePageAuth } from "@/lib/auth/auth";
import NotificationCenter from "./notification-center";

export default async function NotificationsPage() {
  await requirePageAuth();
  return <NotificationCenter />;
}
