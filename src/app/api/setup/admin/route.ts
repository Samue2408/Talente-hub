import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hashPassword } from "@/lib/auth/password";
import { createUser, getUserByEmail } from "@/lib/users/users.service";

interface CreateAdminBody {
  nombres?: string;
  apellidos?: string;
  email?: string;
  password?: string;
  setupSecret?: string;
}

export async function POST(request: Request) {
  try {
    const { env: cloudflareEnv } = await getCloudflareContext();
    const env = cloudflareEnv as CloudflareEnv & {
      SETUP_SECRET?: string;
    };

    if (!env.SETUP_SECRET) {
      return NextResponse.json(
        {
          success: false,
          error: "SETUP_SECRET no está configurado",
        },
        { status: 500 }
      );
    }

    const body = (await request.json()) as CreateAdminBody;

    if (body.setupSecret !== env.SETUP_SECRET) {
      return NextResponse.json(
        {
          success: false,
          error: "No autorizado",
        },
        { status: 401 }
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
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        {
          success: false,
          error: "La contraseña debe tener al menos 8 caracteres",
        },
        { status: 400 }
      );
    }

    const existingUser = await getUserByEmail(env.DB, email);

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Ya existe un usuario con ese correo",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const userId = await createUser(env.DB, {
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
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creando SUPERADMIN:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Error interno del servidor",
      },
      { status: 500 }
    );
  }
}
