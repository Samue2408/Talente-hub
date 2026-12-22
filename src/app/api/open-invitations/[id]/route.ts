import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  activateOpenInvitation,
  deactivateOpenInvitation,
  InvitationConflictError,
  InvitationUnavailableError,
  regenerateOpenInvitationToken,
} from "@/lib/db/invitations";
import { activateOpenRegistrationInvitationSchema } from "@/validation/invitations";

type RouteContext = { params: Promise<{ id: string }> };

function unavailableResponse(error: InvitationUnavailableError) {
  return NextResponse.json(
    {
      error:
        error.reason === "not_found"
          ? "Enlace abierto no encontrado"
          : "El enlace ya no está disponible",
    },
    { status: error.reason === "not_found" ? 404 : 409 },
  );
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const invitationId = Number(rawId);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0) {
    return NextResponse.json({ error: "Enlace abierto no encontrado" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const action =
    typeof body === "object" && body !== null && "action" in body
      ? (body as { action?: unknown }).action
      : undefined;

  try {
    if (action === "deactivate") {
      const deactivated = await deactivateOpenInvitation(authorization.auth, invitationId);
      if (!deactivated) {
        return NextResponse.json(
          { error: "El enlace ya no está activo o no existe" },
          { status: 409 },
        );
      }
      return NextResponse.json({ success: true, estado: "inactive" });
    }

    if (action === "activate") {
      const parsed = activateOpenRegistrationInvitationSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Datos de activación inválidos" },
          { status: 400 },
        );
      }
      const result = await activateOpenInvitation(authorization.auth, invitationId, parsed.data);
      return NextResponse.json({ success: true, estado: "active", ...result });
    }

    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (error) {
    if (error instanceof InvitationUnavailableError) return unavailableResponse(error);
    if (error instanceof InvitationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo actualizar el enlace abierto" }, { status: 500 });
  }
}

/** Genera un token nuevo; el enlace anterior deja de funcionar. */
export async function POST(_request: Request, { params }: RouteContext) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const invitationId = Number(rawId);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0) {
    return NextResponse.json({ error: "Enlace abierto no encontrado" }, { status: 404 });
  }

  try {
    const result = await regenerateOpenInvitationToken(authorization.auth, invitationId);
    return NextResponse.json({ success: true, token: result.token, invitationId: result.invitationId });
  } catch (error) {
    if (error instanceof InvitationUnavailableError) return unavailableResponse(error);
    return NextResponse.json({ error: "No se pudo regenerar el enlace abierto" }, { status: 500 });
  }
}
