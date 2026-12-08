import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/auth";
import { hashPassword } from "@/lib/auth/password";
import { createUser, listManagedUsers } from "@/lib/users/users.service";

const createPsychologistSchema = z.object({
  nombres: z.string().trim().min(1).max(100),
  apellidos: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

export async function GET() {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  try {
    return NextResponse.json({ users: await listManagedUsers() });
  } catch {
    return NextResponse.json(
      { error: "No se pudo cargar el listado de usuarios" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createPsychologistSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa los datos; la contraseña debe tener al menos 8 caracteres" },
      { status: 400 },
    );
  }

  try {
    const passwordHash = await hashPassword(parsed.data.password);
    const userId = await createUser({
      ...parsed.data,
      passwordHash,
      role: "PSICOLOGA",
    });

    return NextResponse.json({ success: true, userId }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && /unique constraint/i.test(error.message)) {
      return NextResponse.json(
        { error: "Ya existe un usuario con ese correo" },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "No se pudo crear el usuario" },
      { status: 500 },
    );
  }
}
