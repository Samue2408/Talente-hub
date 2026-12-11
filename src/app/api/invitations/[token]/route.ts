import { NextResponse } from "next/server";
import {
  completeInvitation,
  InvitationConflictError,
  InvitationReferenceError,
  InvitationUnavailableError,
} from "@/lib/db/invitations";
import { invitationUpdateSchema } from "@/validation/invitations";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  if (!token || token.length < 32 || token.length > 128) {
    return NextResponse.json({ error: "Enlace de invitación inválido" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = invitationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos ingresados y las selecciones" },
      { status: 400 },
    );
  }

  try {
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

    return NextResponse.json(
      { error: "No se pudieron guardar los cambios" },
      { status: 500 },
    );
  }
}
