import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { changeOwnPassword, getUserById } from "@/lib/users/users.service";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden",
  });

export async function PATCH(request: Request) {
  // requireAuth bloquea a quienes tienen un reseteo pendiente: esos usuarios
  // deben usar /cambiar-contrasena y /api/auth/password.
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Contraseña inválida" },
      { status: 400 },
    );
  }

  try {
    const user = await getUserById(authorization.auth.user.id);
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    const currentPasswordIsValid = await verifyPassword(
      parsed.data.currentPassword,
      user.password_hash,
    );
    if (!currentPasswordIsValid) {
      return NextResponse.json(
        { error: "La contraseña actual no es correcta" },
        { status: 400 },
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const updated = await changeOwnPassword(
      user.id,
      authorization.auth.sessionId,
      passwordHash,
    );
    if (!updated) {
      return NextResponse.json(
        { error: "No se pudo actualizar la contraseña" },
        { status: 409 },
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar la contraseña" },
      { status: 500 },
    );
  }
}
