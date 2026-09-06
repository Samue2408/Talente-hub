import { cookies } from "next/headers";
import { createSession, verifySession } from "../session/sessions.service";

const SESSION_DURATION_DAYS  = 1;

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);

  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    data
  );

  const hashBytes = new Uint8Array(hashBuffer);

  return Array.from(hashBytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function generateSession(userId: number) {

  const token = generateToken();

  const tokenHash = await hashToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  // Guardar SOLO el hash en D1
  await createSession({
    userId,
    tokenHash,
    expiresAt
  });

  //  Devolver el token original
  //  Este NO se guarda en D1.
  return {
    token,
    expiresAt,
  };
}

export async function getCurrentSession() {
  const cookieStore = await cookies();

  const token = cookieStore.get('session')?.value;

  if (!token) {
    return null;
  }

  const tokenHash = await hashToken(token);

  const session = await verifySession(tokenHash);

  if (!session) {
    return null;
  }

  // Sesión revocada
  if (session.revoked_at !== null) {
    return null;
  }

  // Sesión expirada
  if (Date.parse(session.expires_at) <= Date.now()) {
    return null;
  }

  // Usuario inactivo
  if (session.activo !== 1) {
    return null;
  }

  return {
    sessionId: session.id,
    user: {
      id: session.user_id,
      nombres: session.nombres,
      apellidos: session.apellidos,
      email: session.email,
      rol_fk: session.rol_fk,
    },
  };
}