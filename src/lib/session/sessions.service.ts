import { getCloudflareContext } from "@opennextjs/cloudflare";



export interface CreateSessionInput {
  userId: number;
  tokenHash: string;
  expiresAt: string;
}

export interface Session {
  id: number;
  usuario_fk: number;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;

  user_id: number;
  nombres: string;
  apellidos: string;
  email: string;
  activo: number;
  password_reset_required: number;
  rol_fk: number;
  rol_nombre: string;
}

export async function createSession(input: CreateSessionInput): Promise<void> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv; 
  await env.DB.prepare(
    `
      INSERT INTO sesiones (
        usuario_fk,
        token_hash,
        expires_at
      )
      VALUES (?, ?, ?)
    `,
  )
    .bind(input.userId, input.tokenHash, input.expiresAt)
    .run();
}

export async function verifySession(token: string): Promise<Session | null> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;

  const session = await env.DB.prepare(
    `
      SELECT
        s.id,
        s.usuario_fk,
        s.token_hash,
        s.expires_at,
        s.revoked_at,

        u.id AS user_id,
        u.nombres,
        u.apellidos,
        u.email,
        u.activo,
        u.password_reset_required,
        u.rol_fk,
        r.nombre AS rol_nombre

      FROM sesiones s

      INNER JOIN usuarios u
        ON u.id = s.usuario_fk

      INNER JOIN roles r
        ON r.id = u.rol_fk

      WHERE s.token_hash = ?
      LIMIT 1
    `,
  )
    .bind(token)
    .first<Session>();

  return session;
}

export async function revokeSession(token: string): Promise<void> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;

  await env.DB.prepare(
    `
      UPDATE sesiones
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE token_hash = ?
    `,
  )
    .bind(token)
    .run();
}

export async function revokeSessionsForUser(userId: number): Promise<void> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;

  await env.DB.prepare(
    `
      UPDATE sesiones
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE usuario_fk = ?
        AND revoked_at IS NULL
    `,
  )
    .bind(userId)
    .run();
}
