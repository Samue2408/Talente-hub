import { getCloudflareContext } from "@opennextjs/cloudflare";



export type UserRole = "SUPERADMIN" | "PSICOLOGA";

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  password_hash: string;
  rol_fk: number;
  activo: number;
  password_reset_required: number;
  created_at: string;
  updated_at: string;
}

export interface CreateUserInput {
  nombres: string;
  apellidos: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface ManagedUser {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  activo: number;
  password_reset_required: number;
  created_at: string;
  rol_nombre: UserRole;
}

export interface NotificationRecipient {
  id: number;
  nombres: string;
  apellidos: string;
}

export async function listActivePsychologistRecipients(): Promise<NotificationRecipient[]> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const result = await env.DB
    .prepare(`
      SELECT u.id, u.nombres, u.apellidos
      FROM usuarios u
      INNER JOIN roles r ON r.id = u.rol_fk
      WHERE u.activo = 1 AND r.nombre = 'PSICOLOGA'
      ORDER BY u.nombres COLLATE NOCASE, u.apellidos COLLATE NOCASE
    `)
    .all<NotificationRecipient>();

  return result.results;
}

export async function listManagedUsers(): Promise<ManagedUser[]> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const result = await env.DB
    .prepare(
      `
      SELECT u.id, u.nombres, u.apellidos, u.email, u.activo,
        u.password_reset_required,
        u.created_at, r.nombre AS rol_nombre
      FROM usuarios u
      INNER JOIN roles r ON r.id = u.rol_fk
      ORDER BY u.nombres COLLATE NOCASE, u.apellidos COLLATE NOCASE
    `,
    )
    .all<ManagedUser>();

  return result.results;
}

export async function getUserByEmail(
  email: string,
): Promise<User | null> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const result = await env.DB
    .prepare(
      `
      SELECT
        u.id,
        u.nombres,
        u.apellidos,
        u.email,
        u.password_hash,
        u.rol_fk,
        u.activo,
        u.password_reset_required,
        u.created_at,
        u.updated_at
      FROM usuarios u
      WHERE LOWER(u.email) = LOWER(?)
      LIMIT 1
    `,
    )
    .bind(email.trim())
    .first<User>();

  return result ?? null;
}

export async function getUserById(
  userId: number,
): Promise<User | null> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv; 
  const result = await env.DB
    .prepare(
      `
      SELECT
        u.id,
        u.nombres,
        u.apellidos,
        u.email,
        u.password_hash,
        u.rol_fk,
        u.activo,
        u.password_reset_required,
        u.created_at,
        u.updated_at
      FROM usuarios u
      WHERE u.id = ?
      LIMIT 1
    `,
    )
    .bind(userId)
    .first<User>();

  return result ?? null;
}

export async function createUser(
  input: CreateUserInput,
): Promise<number> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const role = await env.DB
    .prepare(
      `
      SELECT id
      FROM roles
      WHERE nombre = ?
      LIMIT 1
    `,
    )
    .bind(input.role)
    .first<{ id: number }>();

  if (!role) {
    throw new Error(`El rol ${input.role} no existe`);
  }

  const result = await env.DB
    .prepare(
      `
      INSERT INTO usuarios (
        nombres,
        apellidos,
        email,
        password_hash,
        rol_fk
      )
      VALUES (?, ?, ?, ?, ?)
    `,
    )
    .bind(
      input.nombres.trim(),
      input.apellidos.trim(),
      input.email.trim().toLowerCase(),
      input.passwordHash,
      role.id,
    )
    .run();

  return result.meta.last_row_id;
}

export async function setUserActive(
  userId: number,
  activo: boolean,
): Promise<boolean> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const statements = [
    env.DB.prepare(
      `
      UPDATE usuarios
      SET
        activo = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    ).bind(activo ? 1 : 0, userId),
  ];

  if (!activo) {
    statements.push(
      env.DB.prepare(
        `
        UPDATE sesiones
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE usuario_fk = ? AND revoked_at IS NULL
      `,
      ).bind(userId),
    );
  }

  const [updateResult] = await env.DB.batch(statements);
  return (updateResult.meta.changes ?? 0) > 0;
}

export async function resetPsychologistPassword(
  userId: number,
  passwordHash: string,
): Promise<boolean> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const [updateResult] = await env.DB.batch([
    env.DB.prepare(
      `
      UPDATE usuarios
      SET password_hash = ?,
        password_reset_required = 1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
        AND rol_fk = (SELECT id FROM roles WHERE nombre = 'PSICOLOGA')
    `,
    ).bind(passwordHash, userId),
    env.DB.prepare(
      `
      UPDATE sesiones
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE usuario_fk = ?
        AND revoked_at IS NULL
        AND EXISTS (
          SELECT 1
          FROM usuarios u
          INNER JOIN roles r ON r.id = u.rol_fk
          WHERE u.id = sesiones.usuario_fk
            AND r.nombre = 'PSICOLOGA'
        )
    `,
    ).bind(userId),
  ]);

  return (updateResult.meta.changes ?? 0) > 0;
}

export async function completeForcedPasswordReset(
  userId: number,
  currentSessionId: number,
  passwordHash: string,
): Promise<boolean> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const [updateResult] = await env.DB.batch([
    env.DB.prepare(
      `
      UPDATE usuarios
      SET password_hash = ?,
        password_reset_required = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND password_reset_required = 1
    `,
    ).bind(passwordHash, userId),
    env.DB.prepare(
      `
      UPDATE sesiones
      SET revoked_at = CURRENT_TIMESTAMP
      WHERE usuario_fk = ?
        AND id != ?
        AND revoked_at IS NULL
    `,
    ).bind(userId, currentSessionId),
  ]);

  return (updateResult.meta.changes ?? 0) > 0;
}

export async function hasSuperAdmin(): Promise<boolean> {
  const { env: cloudflareEnv } = await getCloudflareContext();
  const env = cloudflareEnv as CloudflareEnv;
  const result = await env.DB
    .prepare(
      `
      SELECT 1 AS present
      FROM usuarios u
      INNER JOIN roles r
        ON r.id = u.rol_fk
      WHERE r.nombre = 'SUPERADMIN'
      LIMIT 1
    `,
    )
    .first<{ present: number }>();

  return result !== null;
}
