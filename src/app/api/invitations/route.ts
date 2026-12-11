import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  createRegistrationInvitation,
  listRegistrationInvitations,
  InvitationReferenceError,
} from "@/lib/db/invitations";
import { createRegistrationInvitationSchema } from "@/validation/invitations";

export async function GET() {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const invitations = await listRegistrationInvitations(authorization.auth);
  return NextResponse.json({ invitations });
}

export async function POST(request: Request) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  let body: unknown = {};
  try { body = await request.json(); } catch { /* defaults */ }

  const parsed = createRegistrationInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos de invitación inválidos" }, { status: 400 });
  }

  try {
    const result = await createRegistrationInvitation(authorization.auth, parsed.data);
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof InvitationReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "No se pudo crear la invitación" }, { status: 500 });
  }
}
