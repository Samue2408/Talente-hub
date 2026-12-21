import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashPassword } from "@/lib/auth/password";
import { getClientIp } from "@/lib/auth/login";
import {
  isPublicActionRateLimited,
  recordPublicActionAttempt,
} from "@/lib/auth/login-rate-limit";
import {
  createUser,
  getUserByEmail,
  hasSuperAdmin,
} from "@/lib/users/users.service";

interface CreateAdminBody {
  nombres?: string;
  apellidos?: string;
  email?: string;
  password?: string;
  setupSecret?: string;
}

function secretsMatch(provided: string | undefined, expected: string): boolean {
  if (!provided) {
    return false;
  }

  const encoder = new TextEncoder();
  const a = encoder.encode(provided);
  const b = encoder.encode(expected);

  if (a.length !== b.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a[i] ^ b[i];
  }

  return difference === 0;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request.headers);
    if (await isPublicActionRateLimited("setup-admin", ip)) {
      return NextResponse.json(
        {
          success: false,
          error: "Demasiados intentos. Inténtalo más tarde",
        },
        { status: 429 },
      );
    }

    const { env } = await getCloudflareContext();
    const setupSecret = (env as CloudflareEnv & { SETUP_SECRET?: string })
      .SETUP_SECRET;

    if (!setupSecret) {
      await recordPublicActionAttempt("setup-admin", ip);
      return NextResponse.json(
        {
          success: false,
          error: "No autorizado",
        },
        { status: 401 },
      );
    }

    if (await hasSuperAdmin()) {
      return NextResponse.json(
        {
          success: false,
          error: "La configuración inicial ya se completó",
        },
        { status: 403 },
      );
    }

    const body = (await request.json()) as CreateAdminBody;

    if (!secretsMatch(body.setupSecret, setupSecret)) {
      await recordPublicActionAttempt("setup-admin", ip);
      return NextResponse.json(
        {
          success: false,
          error: "No autorizado",
        },
        { status: 401 },
      );
    }

    const nombres = body.nombres?.trim();
    const apellidos = body.apellidos?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password;

    if (!nombres || !apellidos || !email || !password) {
      return NextResponse.json(
        {
          success: false,
          error: "Todos los campos son obligatorios",
        },
        { status: 400 },
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "La contraseña debe tener al menos 8 caracteres",
        },
        { status: 400 },
      );
    }

    const existingUser = await getUserByEmail(email);

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Ya existe un usuario con ese correo",
        },
        { status: 409 },
      );
    }

    const passwordHash = await hashPassword(password);

    const userId = await createUser({
      nombres,
      apellidos,
      email,
      passwordHash,
      role: "SUPERADMIN",
    });

    return NextResponse.json(
      {
        success: true,
        message: "SUPERADMIN creado correctamente",
        userId,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Error interno del servidor",
      },
      { status: 500 },
    );
  }
}
