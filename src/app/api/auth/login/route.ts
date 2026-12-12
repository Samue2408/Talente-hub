import { NextResponse } from "next/server";
import { getClientIp, loginWithCredentials } from "@/lib/auth/login";
import { setSessionCookie } from "@/lib/auth/session";

interface LoginBody {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginBody;
    const email = body.email?.trim() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "No se pudo iniciar sesión",
        },
        { status: 400 },
      );
    }

    const result = await loginWithCredentials(
      email,
      password,
      getClientIp(request.headers),
    );

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          message: result.message,
        },
        { status: result.status },
      );
    }

    await setSessionCookie(result.token, result.expiresAt);

    return NextResponse.json(
      {
        success: true,
        message: "Inicio de sesión correcto",
        redirectTo: result.passwordResetRequired ? "/cambiar-contrasena" : "/dashboard",
      },
      { status: 200 },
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
