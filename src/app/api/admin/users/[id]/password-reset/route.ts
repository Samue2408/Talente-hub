import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { generateTemporaryPassword, hashPassword } from "@/lib/auth/password";
import { resetPsychologistPassword } from "@/lib/users/users.service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const userId = Number(rawId);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Psicóloga no encontrada" }, { status: 404 });
  }

  try {
    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await hashPassword(temporaryPassword);
    const updated = await resetPsychologistPassword(userId, passwordHash);
    if (!updated) {
      return NextResponse.json({ error: "Psicóloga no encontrada" }, { status: 404 });
    }

    return NextResponse.json({ success: true, temporaryPassword });
  } catch {
    return NextResponse.json(
      { error: "No se pudo restablecer la contraseña" },
      { status: 500 },
    );
  }
}
