import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  CandidateConflictError,
  CandidateReferenceError,
  createCandidate,
} from "@/lib/db/candidates";
import { createCandidateSchema } from "@/validation/candidates";

export async function POST(request: Request) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createCandidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos ingresados y las selecciones de catálogos" },
      { status: 400 },
    );
  }

  try {
    const candidateId = await createCandidate(authorization.auth, parsed.data);
    return NextResponse.json({ success: true, candidateId }, { status: 201 });
  } catch (error) {
    if (error instanceof CandidateConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    if (error instanceof CandidateReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { error: "No se pudo crear el aspirante" },
      { status: 500 },
    );
  }
}
