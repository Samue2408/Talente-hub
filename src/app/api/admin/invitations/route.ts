import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { listAdminInvitations } from "@/lib/db/invitations";

export async function GET() {
  const authorization = await requireRole(["SUPERADMIN", "PSICOLOGA"]);
  if (!authorization.ok) return authorization.response;

  const invitations = await listAdminInvitations(authorization.auth);
  return NextResponse.json({ invitations });
}
