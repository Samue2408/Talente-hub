import { NextResponse } from "next/server";
import { getCurrentSession } from "./session";

export async function requireAuth() {
  const session = await getCurrentSession();

  if (!session) {
    return {
      authenticated: false as const,
      response: NextResponse.json(
        {
          success: false,
          error: 'No autenticado',
        },
        { status: 401 }
      ),
    };
  }

  return {
    authenticated: true as const,
    session,
  };
}