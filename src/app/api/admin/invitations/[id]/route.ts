import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  InvitationConflictError,
  InvitationReferenceError,
  InvitationUnavailableError,
  reissueAdminInvitation,
} from "@/lib/db/invitations";
import { createInvitationSchema } from "@/validation/invitations";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const invitationId = Number(rawId);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Vigencia de invitación inválida" }, { status: 400 });
  }

  try {
    const result = await reissueAdminInvitation(
      authorization.auth,
      invitationId,
      parsed.data.expiresInDays,
    );
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    if (error instanceof InvitationUnavailableError) {
      return NextResponse.json(
        { error: "La invitación no existe o no está disponible" },
        { status: error.reason === "not_found" ? 404 : 409 },
      );
    }
    if (error instanceof InvitationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof InvitationReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo reemitir la invitación" }, { status: 500 });
  }
}
