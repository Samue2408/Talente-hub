export type UserRole = "SUPERADMIN" | "PSICOLOGA";

export interface User {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  password_hash: string;
  rol_fk: number;
  activo: number;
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

export async function getUserByEmail(
  db: D1Database,
  email: string,
): Promise<User | null> {
  const result = await db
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
  db: D1Database,
  userId: number,
): Promise<User | null> {
  const result = await db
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
  db: D1Database,
  input: CreateUserInput,
): Promise<number> {
  const role = await db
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

  const result = await db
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
  db: D1Database,
  userId: number,
  activo: boolean,
): Promise<void> {
  await db
    .prepare(
      `
      UPDATE usuarios
      SET
        activo = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    )
    .bind(activo ? 1 : 0, userId)
    .run();
}
