import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/auth";
import { updateUserProfile } from "@/lib/users/users.service";

const profileSchema = z.object({
  nombres: z.string().trim().min(1).max(100),
  apellidos: z.string().trim().min(1).max(100),
  telefono: z.string().trim().max(20).nullable().optional(),
});

export async function PATCH(request: Request) {
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos del perfil" },
      { status: 400 },
    );
  }

  try {
    const updated = await updateUserProfile(authorization.auth.user.id, {
      nombres: parsed.data.nombres,
      apellidos: parsed.data.apellidos,
      telefono: parsed.data.telefono?.trim() || null,
    });
    if (!updated) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el perfil" },
      { status: 500 },
    );
  }
}
