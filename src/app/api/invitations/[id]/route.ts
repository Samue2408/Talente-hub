import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  completeInvitation,
  completeRegistrationInvitation,
  getInvitationForm,
  InvitationConflictError,
  InvitationReferenceError,
  InvitationUnavailableError,
  revokeRegistrationInvitation,
} from "@/lib/db/invitations";
import { invitationRegisterSchema, invitationUpdateSchema } from "@/validation/invitations";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const invitationId = Number(rawId);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  const revoked = await revokeRegistrationInvitation(authorization.auth, invitationId);
  if (!revoked) {
    return NextResponse.json({ error: "La invitación ya no está activa o no existe" }, { status: 409 });
  }

  return NextResponse.json({ success: true });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: token } = await params;
  if (!token || token.length < 32 || token.length > 128) {
    return NextResponse.json({ error: "Enlace de invitación inválido" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const lookup = await getInvitationForm(token);
  if (lookup.status !== "ok") {
    const status = lookup.status === "not_found" ? 404 : 410;
    return NextResponse.json({ error: "El enlace de invitación ya no está disponible" }, { status });
  }

  try {
    if (lookup.tipo === "Invitacion") {
      const parsed = invitationRegisterSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Revisa los datos ingresados y las selecciones" }, { status: 400 });
      }
      const result = await completeRegistrationInvitation(token, parsed.data);
      return NextResponse.json({ success: true, candidateId: result.candidateId });
    }

    const parsed = invitationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Revisa los datos ingresados y las selecciones" }, { status: 400 });
    }
    await completeInvitation(token, parsed.data);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof InvitationUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.reason === "not_found" ? 404 : 410 },
      );
    }
    if (error instanceof InvitationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof InvitationReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "No se pudieron guardar los cambios" }, { status: 500 });
  }
}
