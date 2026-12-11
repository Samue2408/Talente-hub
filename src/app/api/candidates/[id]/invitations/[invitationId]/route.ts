import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { revokeCandidateInvitation } from "@/lib/db/invitations";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; invitationId: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId, invitationId: rawInvitationId } = await params;
  const candidateId = Number(rawId);
  const invitationId = Number(rawInvitationId);

  if (
    !Number.isSafeInteger(candidateId) ||
    candidateId <= 0 ||
    !Number.isSafeInteger(invitationId) ||
    invitationId <= 0
  ) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  const revoked = await revokeCandidateInvitation(
    authorization.auth,
    candidateId,
    invitationId,
  );

  if (!revoked) {
    return NextResponse.json(
      { error: "La invitación no existe o ya no está activa" },
      { status: 409 },
    );
  }

  return NextResponse.json({ success: true });
}
