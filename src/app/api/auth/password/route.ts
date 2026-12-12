import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth/auth";
import { hashPassword } from "@/lib/auth/password";
import { completeForcedPasswordReset } from "@/lib/users/users.service";

const passwordSchema = z.object({
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "Las contraseñas no coinciden",
});

export async function PATCH(request: Request) {
  const authorization = await requireAuth({ allowPasswordReset: true });
  if (!authorization.ok) return authorization.response;

  if (!authorization.auth.user.passwordResetRequired) {
    return NextResponse.json(
      { error: "La cuenta no requiere restablecer la contraseña" },
      { status: 409 },
    );
  }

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
    const passwordHash = await hashPassword(parsed.data.password);
    const updated = await completeForcedPasswordReset(
      authorization.auth.user.id,
      authorization.auth.sessionId,
      passwordHash,
    );
    if (!updated) {
      return NextResponse.json(
        { error: "La contraseña ya fue actualizada o la sesión expiró" },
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
