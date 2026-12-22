import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  createOpenRegistrationInvitation,
  InvitationReferenceError,
  InvitationUnavailableError,
} from "@/lib/db/invitations";
import { createOpenRegistrationInvitationSchema } from "@/validation/invitations";

export async function POST(request: Request) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createOpenRegistrationInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de enlace inválidos" },
      { status: 400 },
    );
  }

  try {
    const result = await createOpenRegistrationInvitation(authorization.auth, parsed.data);
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof InvitationReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof InvitationUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "No se pudo crear el enlace abierto" }, { status: 500 });
  }
}
