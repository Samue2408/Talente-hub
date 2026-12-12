import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  clearSessionCookie,
  hashToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { revokeSession } from "@/lib/session/sessions.service";
import { requireAuth } from "@/lib/auth/auth";

export async function POST() {
  const auth = await requireAuth({ allowPasswordReset: true });

  if (!auth.ok) {
    return auth.response;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      const tokenHash = await hashToken(token);
      await revokeSession(tokenHash);
    }

    await clearSessionCookie();

    return NextResponse.json({
      success: true,
      message: "Sesión cerrada",
    });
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
