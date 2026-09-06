import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentSession, hashToken } from "@/lib/auth/session";
import { revokeSession } from "@/lib/session/sessions.service";

export async function POST() {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json(
      {
        success: false,
        error: "Sin sesion activa",
      },
      { status: 401 },
    );
  }
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (token) {
      const tokenHash = await hashToken(token);

      await revokeSession(tokenHash);
    }

    cookieStore.delete("session");

    return NextResponse.json({
      success: true,
      message: "Sesión cerrada",
    });
  } catch (error) {
    console.error("Error cerrando sesión:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Error interno del servidor",
      },
      { status: 500 },
    );
  }
}
