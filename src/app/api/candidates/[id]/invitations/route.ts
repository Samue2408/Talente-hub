import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { createCandidateInvitation } from "@/lib/db/invitations";
import { createInvitationSchema } from "@/validation/invitations";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const candidateId = Number(rawId);
  if (!Number.isSafeInteger(candidateId) || candidateId <= 0) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // Sin cuerpo se usa la vigencia predeterminada.
  }

  const parsed = createInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Vigencia de invitación inválida" }, { status: 400 });
  }

  try {
    const created = await createCandidateInvitation(
      authorization.auth,
      candidateId,
      parsed.data.expiresInDays,
    );

    if (!created) {
      return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        token: created.token,
        invitation: created.invitation,
        path: `/invitacion/${created.token}`,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear el enlace de invitación" },
      { status: 500 },
    );
  }
}
