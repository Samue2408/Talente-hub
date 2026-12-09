import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  CandidateConflictError,
  CandidateReferenceError,
  updateCandidateOwner,
} from "@/lib/db/candidates";
import { updateCandidateOwnerSchema } from "@/validation/candidates";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const candidateId = Number(rawId);
  if (!Number.isSafeInteger(candidateId) || candidateId <= 0) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateCandidateOwnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Selecciona una propietaria válida" }, { status: 400 });
  }

  try {
    const updated = await updateCandidateOwner(
      authorization.auth,
      candidateId,
      parsed.data.propietario_psicologa_fk,
    );

    if (!updated) {
      return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof CandidateConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    if (error instanceof CandidateReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "No se pudo actualizar la asignación" },
      { status: 500 },
    );
  }
}
