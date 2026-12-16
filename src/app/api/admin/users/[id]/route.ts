import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/auth";
import { setUserActive } from "@/lib/users/users.service";

const updateStatusSchema = z.object({ activo: z.boolean() });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const userId = Number(rawId);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateStatusSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }

  if (!parsed.data.activo && userId === authorization.auth.user.id) {
    return NextResponse.json(
      { error: "No puedes desactivar tu propia cuenta" },
      { status: 400 },
    );
  }

  try {
    const result = await setUserActive(userId, parsed.data.activo);
    if (!result.ok) {
      if (result.reason === "last_superadmin") {
        return NextResponse.json(
          { error: "No se puede desactivar al único SUPERADMIN activo" },
          { status: 409 },
        );
      }
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el usuario" },
      { status: 500 },
    );
  }
}
