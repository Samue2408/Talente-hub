import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/auth";
import InvitationsAdmin from "./invitations-admin";

export default async function InvitationsPage() {
  const auth = await requirePageAuth();
  if (auth.user.role !== "SUPERADMIN") redirect("/dashboard");

  return <InvitationsAdmin />;
}
