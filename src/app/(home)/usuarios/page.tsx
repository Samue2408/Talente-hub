import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/auth";
import UsersAdmin from "./users-admin";

export default async function UsersPage() {
  const auth = await requirePageAuth();
  if (auth.user.role !== "SUPERADMIN") redirect("/dashboard");

  return <UsersAdmin currentUserId={auth.user.id} />;
}
