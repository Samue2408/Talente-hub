import { cookies } from "next/headers";
import type { UserRole } from "@/lib/users/users.service";
import { createSession, verifySession } from "../session/sessions.service";

const SESSION_DURATION_DAYS = 1;
export const SESSION_COOKIE_NAME = "session";

const VALID_ROLES: readonly UserRole[] = ["SUPERADMIN", "PSICOLOGA"];

export type AuthenticatedUser = {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  role: UserRole;
  passwordResetRequired: boolean;
};

export type AuthContext = {
  sessionId: number;
  user: AuthenticatedUser;
};

function isUserRole(value: string): value is UserRole {
  return (VALID_ROLES as readonly string[]).includes(value);
}

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);

  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashBytes = new Uint8Array(hashBuffer);

  return Array.from(hashBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function generateSession(userId: number) {
  const token = generateToken();
  const tokenHash = await hashToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  await createSession({
    userId,
    tokenHash,
    expiresAt,
  });

  return {
    token,
    expiresAt,
  };
}

export async function setSessionCookie(token: string, expiresAt: string) {
  const cookieStore = await cookies();
  const sessionMaxAge = Math.max(
    0,
    Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
  );

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    maxAge: sessionMaxAge,
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    maxAge: 0,
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
}

export async function getCurrentSession(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  const tokenHash = await hashToken(token);
  const session = await verifySession(tokenHash);

  if (!session) {
    return null;
  }

  if (session.revoked_at !== null) {
    return null;
  }

  if (Date.parse(session.expires_at) <= Date.now()) {
    return null;
  }

  if (session.activo !== 1) {
    return null;
  }

  if (!isUserRole(session.rol_nombre)) {
    return null;
  }

  return {
    sessionId: session.id,
    user: {
      id: session.user_id,
      nombres: session.nombres,
      apellidos: session.apellidos,
      email: session.email,
      role: session.rol_nombre,
      passwordResetRequired: session.password_reset_required === 1,
    },
  };
}
