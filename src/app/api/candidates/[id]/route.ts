import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  CandidateConflictError,
  CandidateReferenceError,
  updateCandidate,
} from "@/lib/db/candidates";
import { updateCandidateSchema } from "@/validation/candidates";

export async function PATCH(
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateCandidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos ingresados y las selecciones de catálogos" },
      { status: 400 },
    );
  }

  try {
    const updated = await updateCandidate(authorization.auth, candidateId, parsed.data);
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
      { error: "No se pudo actualizar el aspirante" },
      { status: 500 },
    );
  }
}
