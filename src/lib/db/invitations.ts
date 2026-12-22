import { hashToken } from "@/lib/auth/session";
import {
  AuthorizationError,
  candidateListScope,
  type AuthContext,
} from "@/lib/auth/auth";
import type { CandidateGender } from "@/lib/candidate-profile";
import type { DocumentTypeCode } from "@/lib/candidate-catalogs";
import { getDatabase } from "@/lib/db/client";
import {
  candidateDocumentTaken,
  candidateEmailTaken,
  catalogIdsExist,
} from "@/lib/db/candidates";
import {
  invitationCompletedNotificationStatement,
  openInvitationCompletedNotificationStatement,
} from "@/lib/db/notification-jobs";
import { resolveCuocSelections } from "@/lib/cuoc";

const INVITATION_TYPE_UPDATE = "Actualizacion";
const INVITATION_TYPE_REGISTER = "Invitacion";
const INVITATION_TYPE_OPEN_REGISTER = "RegistroAbierto";
const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * Fecha centinela para `expires_at` (NOT NULL) cuando un enlace abierto no
 * vence. `sin_vencimiento = 1` es la fuente de verdad en consultas y UI.
 */
export const INVITATION_NO_EXPIRATION_AT = "9999-12-31T23:59:59.999Z";

export const INVITATION_EXPIRATION_DAYS = [7, 14, 30] as const;
export type InvitationExpirationDays =
  (typeof INVITATION_EXPIRATION_DAYS)[number];

export type InvitationState =
  | "active"
  | "used"
  | "revoked"
  | "expired"
  | "inactive"
  | "exhausted";

export type CandidateInvitation = {
  id: number;
  tipo: string;
  estado: InvitationState;
  expires_at: string;
  used_at: string | null;
};

export type InvitationUpdateInput = {
  tipo_documento: DocumentTypeCode;
  numero_documento: string;
  departamento_codigo: string;
  ciudad_codigo: string;
  telefono: string;
  email: string;
  genero: CandidateGender | null;
  profesion_manual: string | null;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  cargos: number[];
  profesiones_cuoc?: Array<{ codigo: string; denominacion?: string | null }>;
};

export type RegistrationInvitationInput = {
  nombres: string;
  apellidos: string;
  tipo_documento: DocumentTypeCode;
  numero_documento: string;
  departamento_codigo: string;
  ciudad_codigo: string;
  fecha_nacimiento: string;
  genero: CandidateGender | null;
  profesion_manual: string | null;
  telefono: string;
  email: string;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  referido_por: string | null;
  observacion_cand: string | null;
  notas: string | null;
  cargos: number[];
  profesiones_cuoc?: Array<{ codigo: string; denominacion?: string | null }>;
};

export type InvitationFormCandidate = {
  id: number;
  nombres: string;
  apellidos: string;
  has_cv: boolean;
  tipo_documento: DocumentTypeCode | null;
  numero_documento: string | null;
  departamento_codigo: string | null;
  ciudad_codigo: string | null;
  telefono: string;
  email: string;
  genero: CandidateGender | null;
  profesion_manual: string | null;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  cargos: number[];
  profesiones_cuoc: Array<{ codigo: string; nombre: string; denominacion: string | null }>;
};

export type RegistrationInvitationForm = {
  kind: "register";
  propietario_psicologa_fk: number | null;
  /** `true` cuando el token pertenece a un enlace abierto reutilizable. */
  openLink: boolean;
};

export type OpenInvitationRegistration = {
  candidate_id: number;
  nombre: string;
  email: string | null;
  fecha: string;
};

export type OpenRegistrationInvitation = {
  id: number;
  tipo: typeof INVITATION_TYPE_OPEN_REGISTER;
  estado: "active";
  expires_at: string;
  sin_vencimiento: boolean;
  max_usos: number;
  usos: number;
  propietario_psicologa_fk: number | null;
};

export type RegistrationInvitationListItem = {
  id: number;
  estado: InvitationState;
  expires_at: string;
  used_at: string | null;
  propietario_nombre: string | null;
};

export type AdminInvitationListItem = {
  id: number;
  tipo: string;
  estado: InvitationState;
  expires_at: string;
  used_at: string | null;
  sin_vencimiento: boolean;
  max_usos: number | null;
  usos: number;
  registrados: OpenInvitationRegistration[];
  creado_por_nombre: string | null;
  propietario_psicologa_fk: number | null;
  propietario_nombre: string | null;
  candidato_fk: number | null;
  candidato_nombre: string | null;
  candidato_email: string | null;
};

export type InvitationLookup =
  | {
      status: "ok";
      invitationId: number;
      tipo: "Actualizacion";
      candidate: InvitationFormCandidate;
    }
  | {
      status: "ok";
      invitationId: number;
      tipo: "Invitacion";
      registration: RegistrationInvitationForm;
    }
  | { status: Exclude<InvitationState, "active"> | "not_found" };

export class InvitationUnavailableError extends Error {
  readonly reason: "not_found" | "unavailable";

  constructor(reason: "not_found" | "unavailable") {
    super(
      reason === "not_found"
        ? "El enlace de invitación no existe"
        : "El enlace de invitación ya no está disponible",
    );
    this.name = "InvitationUnavailableError";
    this.reason = reason;
  }
}

export class InvitationConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvitationConflictError";
  }
}

export class InvitationReferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvitationReferenceError";
  }
}

type InvitationStateRow = {
  id: number;
  estado: string;
  expires_at: string;
  used_at: string | null;
  tipo?: string;
  max_usos?: number | null;
  usos?: number;
  sin_vencimiento?: number | null;
};

function stateOf(row: InvitationStateRow, now = Date.now()): InvitationState {
  if (row.tipo === INVITATION_TYPE_OPEN_REGISTER) {
    if (row.estado === "revoked") return "revoked";
    if (row.estado !== "active") return "inactive";
    if (!row.sin_vencimiento && Date.parse(row.expires_at) <= now) return "expired";
    if (row.max_usos != null && (row.usos ?? 0) >= row.max_usos) return "exhausted";
    return "active";
  }

  if (row.used_at !== null || row.estado === "used") return "used";
  if (row.estado === "revoked") return "revoked";
  if (Date.parse(row.expires_at) <= now) return "expired";
  return "active";
}

/**
 * Alcance de gestión de enlaces abiertos: SUPERADMIN ve todos; PSICOLOGA
 * solo los que creó. El filtro se aplica en SQL.
 */
function managedInvitationWhere(
  auth: AuthContext,
  alias = "",
): { sql: string; params: (string | number)[] } {
  if (auth.user.role === "SUPERADMIN") return { sql: "1 = 1", params: [] };
  if (auth.user.role === "PSICOLOGA") {
    const prefix = alias ? `${alias}.` : "";
    return { sql: `${prefix}creado_por_usuario_fk = ?`, params: [auth.user.id] };
  }
  throw new InvitationUnavailableError("unavailable");
}

function generateInvitationToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function scopedCandidateExists(
  auth: AuthContext,
  candidateId: number,
): Promise<boolean> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const row = await db
    .prepare(`SELECT c.id FROM candidatos c WHERE c.id = ? AND ${scope.whereSql} LIMIT 1`)
    .bind(candidateId, ...scope.params)
    .first<{ id: number }>();

  return Boolean(row);
}

export async function createCandidateInvitation(
  auth: AuthContext,
  candidateId: number,
  expiresInDays: InvitationExpirationDays,
): Promise<{ token: string; invitation: CandidateInvitation } | null> {
  const exists = await scopedCandidateExists(auth, candidateId);
  if (!exists) return null;

  const db = await getDatabase();
  const token = generateInvitationToken();
  const tokenHash = await hashToken(token);
  const expiresAt = new Date(Date.now() + expiresInDays * DAY_MS).toISOString();

  const result = await db
    .prepare(`
      INSERT INTO invitaciones (
        candidato_fk, token_hash, estado, tipo, expires_at, creado_por_usuario_fk
      ) VALUES (?, ?, 'active', ?, ?, ?)
    `)
    .bind(candidateId, tokenHash, INVITATION_TYPE_UPDATE, expiresAt, auth.user.id)
    .run();

  const invitationId = result.meta.last_row_id;
  if (!invitationId) {
    throw new Error("No se pudo recuperar el ID de la invitación");
  }

  return {
    token,
    invitation: {
      id: invitationId,
      tipo: INVITATION_TYPE_UPDATE,
      estado: "active",
      expires_at: expiresAt,
      used_at: null,
    },
  };
}


async function assertActivePsychologistOwner(db: D1Database, ownerId: number): Promise<boolean> {
  const owner = await db
    .prepare(`
      SELECT u.id
      FROM usuarios u
      INNER JOIN roles r ON r.id = u.rol_fk
      WHERE u.id = ? AND u.activo = 1 AND r.nombre = 'PSICOLOGA'
      LIMIT 1
    `)
    .bind(ownerId)
    .first<{ id: number }>();
  return Boolean(owner);
}

export async function createRegistrationInvitation(
  auth: AuthContext,
  input: { expiresInDays: InvitationExpirationDays; propietario_psicologa_fk?: number | null },
): Promise<{ token: string; invitation: CandidateInvitation & { propietario_psicologa_fk: number | null } }> {
  const db = await getDatabase();
  let ownerId: number | null = null;

  if (auth.user.role === "PSICOLOGA") {
    ownerId = auth.user.id;
  } else if (auth.user.role === "SUPERADMIN") {
    ownerId = input.propietario_psicologa_fk ?? null;
    if (ownerId !== null) {
      const ok = await assertActivePsychologistOwner(db, ownerId);
      if (!ok) throw new InvitationReferenceError("La propietaria seleccionada no es una psicóloga activa");
    }
  } else {
    throw new InvitationUnavailableError("unavailable");
  }

  const token = generateInvitationToken();
  const tokenHash = await hashToken(token);
  const expiresAt = new Date(Date.now() + input.expiresInDays * DAY_MS).toISOString();

  const result = await db
    .prepare(`
      INSERT INTO invitaciones (
        candidato_fk, token_hash, estado, tipo, expires_at, creado_por_usuario_fk, propietario_psicologa_fk
      ) VALUES (NULL, ?, 'active', ?, ?, ?, ?)
    `)
    .bind(tokenHash, INVITATION_TYPE_REGISTER, expiresAt, auth.user.id, ownerId)
    .run();

  const invitationId = result.meta.last_row_id;
  if (!invitationId) throw new Error("No se pudo recuperar el ID de la invitación");

  return {
    token,
    invitation: {
      id: invitationId,
      tipo: INVITATION_TYPE_REGISTER,
      estado: "active",
      expires_at: expiresAt,
      used_at: null,
      propietario_psicologa_fk: ownerId,
    },
  };
}

export async function createOpenRegistrationInvitation(
  auth: AuthContext,
  input: {
    maxUsos: number;
    expiresInDays: InvitationExpirationDays | null;
    propietario_psicologa_fk?: number | null;
  },
): Promise<{ token: string; invitation: OpenRegistrationInvitation }> {
  const db = await getDatabase();
  let ownerId: number | null = null;

  if (auth.user.role === "PSICOLOGA") {
    ownerId = auth.user.id;
  } else if (auth.user.role === "SUPERADMIN") {
    ownerId = input.propietario_psicologa_fk ?? null;
    if (ownerId !== null) {
      const ok = await assertActivePsychologistOwner(db, ownerId);
      if (!ok) {
        throw new InvitationReferenceError(
          "La propietaria seleccionada no es una psicóloga activa",
        );
      }
    }
  } else {
    throw new InvitationUnavailableError("unavailable");
  }

  const token = generateInvitationToken();
  const tokenHash = await hashToken(token);
  const sinVencimiento = input.expiresInDays === null;
  const expiresAt = input.expiresInDays === null
    ? INVITATION_NO_EXPIRATION_AT
    : new Date(Date.now() + input.expiresInDays * DAY_MS).toISOString();

  const result = await db
    .prepare(`
      INSERT INTO invitaciones (
        candidato_fk, token_hash, estado, tipo, expires_at, creado_por_usuario_fk,
        propietario_psicologa_fk, max_usos, usos, sin_vencimiento
      ) VALUES (NULL, ?, 'active', ?, ?, ?, ?, ?, 0, ?)
    `)
    .bind(
      tokenHash,
      INVITATION_TYPE_OPEN_REGISTER,
      expiresAt,
      auth.user.id,
      ownerId,
      input.maxUsos,
      sinVencimiento ? 1 : 0,
    )
    .run();

  const invitationId = result.meta.last_row_id;
  if (!invitationId) throw new Error("No se pudo recuperar el ID de la invitación");

  return {
    token,
    invitation: {
      id: invitationId,
      tipo: INVITATION_TYPE_OPEN_REGISTER,
      estado: "active",
      expires_at: expiresAt,
      sin_vencimiento: sinVencimiento,
      max_usos: input.maxUsos,
      usos: 0,
      propietario_psicologa_fk: ownerId,
    },
  };
}

export async function deactivateOpenInvitation(
  auth: AuthContext,
  invitationId: number,
): Promise<boolean> {
  const db = await getDatabase();
  const scope = managedInvitationWhere(auth);
  const result = await db
    .prepare(`
      UPDATE invitaciones
      SET estado = 'inactive'
      WHERE id = ? AND tipo = ? AND estado = 'active' AND ${scope.sql}
    `)
    .bind(invitationId, INVITATION_TYPE_OPEN_REGISTER, ...scope.params)
    .run();

  return (result.meta.changes ?? 0) === 1;
}

export async function activateOpenInvitation(
  auth: AuthContext,
  invitationId: number,
  config: { maxUsos: number; expiresInDays: InvitationExpirationDays | null },
): Promise<{ expiresAt: string; sinVencimiento: boolean; maxUsos: number }> {
  const db = await getDatabase();
  const scope = managedInvitationWhere(auth);
  const current = await db
    .prepare(`
      SELECT id, estado, usos
      FROM invitaciones
      WHERE id = ? AND tipo = ? AND ${scope.sql}
      LIMIT 1
    `)
    .bind(invitationId, INVITATION_TYPE_OPEN_REGISTER, ...scope.params)
    .first<{ id: number; estado: string; usos: number }>();

  if (!current) throw new InvitationUnavailableError("not_found");
  if (current.estado === "revoked") {
    throw new InvitationConflictError("El enlace fue revocado y no se puede reactivar.");
  }

  const used = current.usos ?? 0;
  if (config.maxUsos <= used) {
    throw new InvitationConflictError(
      `El límite debe ser mayor que los registros ya realizados (${used}).`,
    );
  }

  const sinVencimiento = config.expiresInDays === null;
  const expiresAt = config.expiresInDays === null
    ? INVITATION_NO_EXPIRATION_AT
    : new Date(Date.now() + config.expiresInDays * DAY_MS).toISOString();

  await db
    .prepare(`
      UPDATE invitaciones
      SET estado = 'active', max_usos = ?, expires_at = ?, sin_vencimiento = ?
      WHERE id = ? AND tipo = ?
    `)
    .bind(
      config.maxUsos,
      expiresAt,
      sinVencimiento ? 1 : 0,
      invitationId,
      INVITATION_TYPE_OPEN_REGISTER,
    )
    .run();

  return { expiresAt, sinVencimiento, maxUsos: config.maxUsos };
}

export async function regenerateOpenInvitationToken(
  auth: AuthContext,
  invitationId: number,
): Promise<{ token: string; invitationId: number }> {
  const db = await getDatabase();
  const scope = managedInvitationWhere(auth);
  const token = generateInvitationToken();
  const tokenHash = await hashToken(token);
  const result = await db
    .prepare(`
      UPDATE invitaciones
      SET token_hash = ?
      WHERE id = ? AND tipo = ? AND ${scope.sql}
    `)
    .bind(tokenHash, invitationId, INVITATION_TYPE_OPEN_REGISTER, ...scope.params)
    .run();

  if ((result.meta.changes ?? 0) !== 1) {
    throw new InvitationUnavailableError("not_found");
  }

  return { token, invitationId };
}

export async function listRegistrationInvitations(
  auth: AuthContext,
): Promise<RegistrationInvitationListItem[]> {
  const db = await getDatabase();
  const where = auth.user.role === "SUPERADMIN"
    ? "i.tipo = ?"
    : "i.tipo = ? AND i.creado_por_usuario_fk = ?";
  const params: (string | number)[] = [INVITATION_TYPE_REGISTER];
  if (auth.user.role !== "SUPERADMIN") params.push(auth.user.id);

  const result = await db
    .prepare(`
      SELECT
        i.id,
        i.estado,
        i.expires_at,
        i.used_at,
        NULLIF(TRIM(COALESCE(p.nombres, '') || ' ' || COALESCE(p.apellidos, '')), '') AS propietario_nombre
      FROM invitaciones i
      LEFT JOIN usuarios p ON p.id = i.propietario_psicologa_fk
      WHERE ${where}
      ORDER BY i.id DESC
      LIMIT 50
    `)
    .bind(...params)
    .all<{ id: number; estado: string; expires_at: string; used_at: string | null; propietario_nombre: string | null }>();

  return result.results.map((row) => ({
    id: row.id,
    estado: stateOf(row),
    expires_at: row.expires_at,
    used_at: row.used_at,
    propietario_nombre: row.propietario_nombre,
  }));
}

export async function listAdminInvitations(
  auth: AuthContext,
): Promise<AdminInvitationListItem[]> {
  const db = await getDatabase();
  const scope = managedInvitationWhere(auth, "i");

  const result = await db
    .prepare(`
      SELECT
        i.id,
        i.tipo,
        i.estado,
        i.expires_at,
        i.used_at,
        i.max_usos,
        i.usos,
        i.sin_vencimiento,
        NULLIF(
          TRIM(COALESCE(creador.nombres, '') || ' ' || COALESCE(creador.apellidos, '')),
          ''
        ) AS creado_por_nombre,
        COALESCE(i.propietario_psicologa_fk, c.propietario_psicologa_fk)
          AS propietario_psicologa_fk,
        NULLIF(
          TRIM(COALESCE(propietaria.nombres, '') || ' ' || COALESCE(propietaria.apellidos, '')),
          ''
        ) AS propietario_nombre,
        c.id AS candidato_fk,
        NULLIF(
          TRIM(COALESCE(c.nombres, '') || ' ' || COALESCE(c.apellidos, '')),
          ''
        ) AS candidato_nombre,
        c.email AS candidato_email
      FROM invitaciones i
      LEFT JOIN candidatos c ON c.id = i.candidato_fk
      LEFT JOIN usuarios creador ON creador.id = i.creado_por_usuario_fk
      LEFT JOIN usuarios propietaria
        ON propietaria.id = COALESCE(i.propietario_psicologa_fk, c.propietario_psicologa_fk)
      WHERE i.tipo IN (?, ?, ?) AND ${scope.sql}
      ORDER BY i.id DESC
    `)
    .bind(
      INVITATION_TYPE_REGISTER,
      INVITATION_TYPE_UPDATE,
      INVITATION_TYPE_OPEN_REGISTER,
      ...scope.params,
    )
    .all<
      Omit<
        AdminInvitationListItem,
        "estado" | "sin_vencimiento" | "usos" | "registrados"
      > & {
        estado: string;
        usos: number | null;
        sin_vencimiento: number;
      }
    >();

  const usageResult = await db
    .prepare(`
      SELECT
        u.invitacion_fk,
        u.created_at,
        c.id AS candidate_id,
        NULLIF(
          TRIM(COALESCE(c.nombres, '') || ' ' || COALESCE(c.apellidos, '')),
          ''
        ) AS nombre,
        c.email
      FROM invitaciones_usos u
      INNER JOIN invitaciones i ON i.id = u.invitacion_fk
      INNER JOIN candidatos c ON c.id = u.candidato_fk
      WHERE i.tipo = ? AND ${scope.sql}
      ORDER BY u.id DESC
    `)
    .bind(INVITATION_TYPE_OPEN_REGISTER, ...scope.params)
    .all<{
      invitacion_fk: number;
      created_at: string;
      candidate_id: number;
      nombre: string | null;
      email: string | null;
    }>();

  const registradosByInvitation = new Map<number, OpenInvitationRegistration[]>();
  for (const usage of usageResult.results) {
    const list = registradosByInvitation.get(usage.invitacion_fk) ?? [];
    list.push({
      candidate_id: usage.candidate_id,
      nombre: usage.nombre ?? `Aspirante #${usage.candidate_id}`,
      email: usage.email,
      fecha: usage.created_at,
    });
    registradosByInvitation.set(usage.invitacion_fk, list);
  }

  return result.results.map((row) => {
    const usos = row.usos ?? 0;
    return {
      ...row,
      usos,
      sin_vencimiento: Boolean(row.sin_vencimiento),
      registrados: registradosByInvitation.get(row.id) ?? [],
      estado: stateOf({ ...row, usos }),
    };
  });
}

export async function countExpiringAdminInvitations(
  auth: AuthContext,
): Promise<number> {
  if (auth.user.role !== "SUPERADMIN") {
    throw new AuthorizationError(403, "Solo un administrador puede consultar este resumen");
  }

  const db = await getDatabase();
  const result = await db
    .prepare(`
      SELECT COUNT(*) AS total
      FROM invitaciones
      WHERE estado = 'active'
        AND used_at IS NULL
        AND datetime(expires_at) > datetime('now')
        AND datetime(expires_at) <= datetime('now', '+7 days')
        AND (max_usos IS NULL OR usos < max_usos)
    `)
    .first<{ total: number }>();

  return result?.total ?? 0;
}

export async function reissueAdminInvitation(
  auth: AuthContext,
  invitationId: number,
  expiresInDays: InvitationExpirationDays,
): Promise<{ token: string; invitationId: number; expiresAt: string }> {
  if (auth.user.role !== "SUPERADMIN") {
    throw new InvitationUnavailableError("unavailable");
  }

  const db = await getDatabase();
  const source = await db
    .prepare(`
      SELECT
        i.id,
        i.tipo,
        i.estado,
        i.expires_at,
        i.used_at,
        i.candidato_fk,
        i.propietario_psicologa_fk,
        c.propietario_psicologa_fk AS candidato_propietaria_fk
      FROM invitaciones i
      LEFT JOIN candidatos c ON c.id = i.candidato_fk
      WHERE i.id = ? AND i.tipo IN (?, ?)
      LIMIT 1
    `)
    .bind(invitationId, INVITATION_TYPE_REGISTER, INVITATION_TYPE_UPDATE)
    .first<{
      id: number;
      tipo: string;
      estado: string;
      expires_at: string;
      used_at: string | null;
      candidato_fk: number | null;
      propietario_psicologa_fk: number | null;
      candidato_propietaria_fk: number | null;
    }>();

  if (!source) throw new InvitationUnavailableError("not_found");
  if (stateOf(source) === "used") {
    throw new InvitationConflictError("Las invitaciones usadas no se pueden reemitir.");
  }
  if (source.tipo === INVITATION_TYPE_UPDATE && source.candidato_fk === null) {
    throw new InvitationUnavailableError("unavailable");
  }

  const ownerId = source.propietario_psicologa_fk ?? source.candidato_propietaria_fk;
  if (
    source.tipo === INVITATION_TYPE_REGISTER &&
    ownerId !== null &&
    !(await assertActivePsychologistOwner(db, ownerId))
  ) {
    throw new InvitationReferenceError(
      "La psicóloga asignada ya no está activa. Revisa la asignación antes de emitir otro enlace.",
    );
  }

  const token = generateInvitationToken();
  const tokenHash = await hashToken(token);
  const expiresAt = new Date(Date.now() + expiresInDays * DAY_MS).toISOString();
  const results = await db.batch([
    db
      .prepare(`
        UPDATE invitaciones
        SET estado = 'revoked'
        WHERE id = ? AND estado = 'active' AND used_at IS NULL
      `)
      .bind(invitationId),
    db
      .prepare(`
        INSERT INTO invitaciones (
          candidato_fk,
          token_hash,
          estado,
          tipo,
          expires_at,
          creado_por_usuario_fk,
          propietario_psicologa_fk
        )
        SELECT
          i.candidato_fk,
          ?,
          'active',
          i.tipo,
          ?,
          ?,
          COALESCE(i.propietario_psicologa_fk, c.propietario_psicologa_fk)
        FROM invitaciones i
        LEFT JOIN candidatos c ON c.id = i.candidato_fk
        WHERE i.id = ? AND i.estado = 'revoked' AND i.used_at IS NULL
      `)
      .bind(tokenHash, expiresAt, auth.user.id, invitationId),
  ]);
  const newInvitationId = results[1]?.meta.last_row_id;
  if (!newInvitationId || (results[1].meta.changes ?? 0) !== 1) {
    throw new InvitationConflictError(
      "La invitación cambió de estado y no se pudo reemitir.",
    );
  }

  return { token, invitationId: newInvitationId, expiresAt };
}

export async function revokeRegistrationInvitation(
  auth: AuthContext,
  invitationId: number,
): Promise<boolean> {
  const db = await getDatabase();
  const where = auth.user.role === "SUPERADMIN"
    ? "id = ? AND tipo = ? AND estado = 'active' AND used_at IS NULL"
    : "id = ? AND tipo = ? AND estado = 'active' AND used_at IS NULL AND creado_por_usuario_fk = ?";
  const params: (string | number)[] = [invitationId, INVITATION_TYPE_REGISTER];
  if (auth.user.role !== "SUPERADMIN") params.push(auth.user.id);

  const result = await db
    .prepare(`UPDATE invitaciones SET estado = 'revoked' WHERE ${where}`)
    .bind(...params)
    .run();
  return (result.meta.changes ?? 0) === 1;
}

export async function listCandidateInvitations(
  auth: AuthContext,
  candidateId: number,
): Promise<CandidateInvitation[] | null> {
  const exists = await scopedCandidateExists(auth, candidateId);
  if (!exists) return null;

  const db = await getDatabase();
  const result = await db
    .prepare(`
      SELECT id, tipo, estado, expires_at, used_at
      FROM invitaciones
      WHERE candidato_fk = ?
      ORDER BY id DESC
    `)
    .bind(candidateId)
    .all<{ id: number; tipo: string; estado: string; expires_at: string; used_at: string | null }>();

  return result.results.map((row) => ({
    id: row.id,
    tipo: row.tipo,
    estado: stateOf(row),
    expires_at: row.expires_at,
    used_at: row.used_at,
  }));
}

export async function revokeCandidateInvitation(
  auth: AuthContext,
  candidateId: number,
  invitationId: number,
): Promise<boolean> {
  const exists = await scopedCandidateExists(auth, candidateId);
  if (!exists) return false;

  const db = await getDatabase();
  const result = await db
    .prepare(`
      UPDATE invitaciones
      SET estado = 'revoked'
      WHERE id = ? AND candidato_fk = ?
        AND estado = 'active' AND used_at IS NULL
    `)
    .bind(invitationId, candidateId)
    .run();

  return (result.meta.changes ?? 0) === 1;
}

export async function getInvitationForm(token: string): Promise<InvitationLookup> {
  const db = await getDatabase();
  const tokenHash = await hashToken(token);
  const row = await db
    .prepare(`
      SELECT
        i.id,
        i.tipo,
        i.estado,
        i.expires_at,
        i.used_at,
        i.max_usos,
        i.usos,
        i.sin_vencimiento,
        i.propietario_psicologa_fk,
        c.id AS candidate_id,
        c.nombres,
        c.apellidos,
        c.tipo_documento,
        c.numero_documento,
        c.departamento_codigo,
        c.ciudad_codigo,
        c.telefono,
        c.email,
        c.genero,
        c.profesion_manual,
        c.cv_object_key,
        c.nivel_academico_fk,
        c.disponibilidad_fk
      FROM invitaciones i
      LEFT JOIN candidatos c ON c.id = i.candidato_fk
      WHERE i.token_hash = ?
      LIMIT 1
    `)
    .bind(tokenHash)
    .first<{
      id: number;
      tipo: string;
      estado: string;
      expires_at: string;
      used_at: string | null;
      max_usos: number | null;
      usos: number;
      sin_vencimiento: number;
      propietario_psicologa_fk: number | null;
      candidate_id: number | null;
      nombres: string | null;
      apellidos: string | null;
      tipo_documento: DocumentTypeCode | null;
      numero_documento: string | null;
      departamento_codigo: string | null;
      ciudad_codigo: string | null;
      telefono: string | null;
      email: string | null;
      genero: CandidateGender | null;
      profesion_manual: string | null;
      cv_object_key: string | null;
      nivel_academico_fk: number | null;
      disponibilidad_fk: number | null;
    }>();

  if (!row) return { status: "not_found" };

  const state = stateOf(row);
  if (state !== "active") return { status: state };

  if (row.tipo === INVITATION_TYPE_REGISTER || row.tipo === INVITATION_TYPE_OPEN_REGISTER) {
    return {
      status: "ok",
      invitationId: row.id,
      tipo: "Invitacion",
      registration: {
        kind: "register",
        propietario_psicologa_fk: row.propietario_psicologa_fk ?? null,
        openLink: row.tipo === INVITATION_TYPE_OPEN_REGISTER,
      },
    };
  }

  if (row.tipo !== INVITATION_TYPE_UPDATE) return { status: "not_found" };
  if (!row.candidate_id) return { status: "not_found" };

  const [cargos, profesiones] = await Promise.all([
    db
      .prepare("SELECT cargo_fk AS id FROM candidatos_cargo WHERE candidato_fk = ?")
      .bind(row.candidate_id)
      .all<{ id: number }>(),
    db
      .prepare("SELECT codigo, nombre, denominacion FROM candidatos_cuoc WHERE candidato_fk = ? ORDER BY nombre ASC, codigo ASC")
      .bind(row.candidate_id)
      .all<{ codigo: string; nombre: string; denominacion: string | null }>(),
  ]);

  return {
    status: "ok",
    invitationId: row.id,
    tipo: "Actualizacion",
    candidate: {
      id: row.candidate_id,
      nombres: row.nombres ?? "",
      apellidos: row.apellidos ?? "",
      has_cv: Boolean(row.cv_object_key),
      tipo_documento: row.tipo_documento,
      numero_documento: row.numero_documento,
      departamento_codigo: row.departamento_codigo,
      ciudad_codigo: row.ciudad_codigo,
      telefono: row.telefono ?? "",
      email: row.email ?? "",
      genero: row.genero,
      profesion_manual: row.profesion_manual,
      nivel_academico_fk: row.nivel_academico_fk ?? 0,
      disponibilidad_fk: row.disponibilidad_fk ?? 0,
      cargos: cargos.results.map((item) => item.id),
      profesiones_cuoc: profesiones.results.map((p) => ({ codigo: p.codigo, nombre: p.nombre, denominacion: p.denominacion ?? null })),
    },
  };
}

async function assertInvitationCatalogs(db: D1Database, input: { nivel_academico_fk: number; disponibilidad_fk: number; cargos: number[] }) {
  const cargoIds = [...new Set(input.cargos)];
  const [validLevel, validAvailability, validJobs] = await Promise.all([
    catalogIdsExist(db, "nivel_academico", [input.nivel_academico_fk]),
    catalogIdsExist(db, "disponibilidades", [input.disponibilidad_fk]),
    catalogIdsExist(db, "cargos", cargoIds),
  ]);
  if (!validLevel || !validAvailability || !validJobs) {
    throw new InvitationReferenceError("Uno o más valores seleccionados ya no son válidos");
  }
  return { cargoIds };
}

export async function completeInvitation(
  token: string,
  input: InvitationUpdateInput,
): Promise<{ candidateId: number }> {
  const db = await getDatabase();
  const tokenHash = await hashToken(token);
  const row = await db
    .prepare(`
      SELECT
        i.id,
        i.tipo,
        i.estado,
        i.expires_at,
        i.used_at,
        c.id AS candidate_id,
        c.propietario_psicologa_fk
      FROM invitaciones i
      INNER JOIN candidatos c ON c.id = i.candidato_fk
      WHERE i.token_hash = ?
      LIMIT 1
    `)
    .bind(tokenHash)
    .first<{
      id: number;
      tipo: string;
      estado: string;
      expires_at: string;
      used_at: string | null;
      candidate_id: number;
      propietario_psicologa_fk: number | null;
    }>();

  if (!row) throw new InvitationUnavailableError("not_found");
  if (row.tipo !== INVITATION_TYPE_UPDATE) throw new InvitationUnavailableError("unavailable");
  if (stateOf(row) !== "active") throw new InvitationUnavailableError("unavailable");

  const { cargoIds } = await assertInvitationCatalogs(db, input);

  const email = input.email.trim().toLowerCase();
  if (
    await candidateEmailTaken(
      db,
      email,
      row.propietario_psicologa_fk,
      row.candidate_id,
    )
  ) {
    throw new InvitationConflictError(
      "Ya existe un aspirante con ese correo para esta psicóloga",
    );
  }

  if (
    await candidateDocumentTaken(
      db,
      input.tipo_documento,
      input.numero_documento,
      row.propietario_psicologa_fk,
      row.candidate_id,
    )
  ) {
    throw new InvitationConflictError(
      "Ya existe un aspirante con ese documento para esta psicóloga",
    );
  }

  // El token se consume antes de escribir para que dos envíos simultáneos
  // no puedan reutilizar el mismo enlace.
  const claim = await db
    .prepare(`
      UPDATE invitaciones
      SET estado = 'used', used_at = CURRENT_TIMESTAMP
      WHERE id = ? AND estado = 'active' AND used_at IS NULL
        AND datetime(expires_at) > datetime('now')
    `)
    .bind(row.id)
    .run();

  if ((claim.meta.changes ?? 0) !== 1) {
    throw new InvitationUnavailableError("unavailable");
  }

  const profesiones = resolveCuocSelections(input.profesiones_cuoc ?? []);
  const requestedCuoc = [...new Set((input.profesiones_cuoc ?? []).map((p) => String(p.codigo ?? "").trim()).filter(Boolean))];
  if (requestedCuoc.length !== profesiones.length) {
    throw new InvitationReferenceError("Una o más profesiones CUOC seleccionadas ya no son válidas");
  }

  const statements = [
    db
      .prepare(`
        UPDATE candidatos SET
          tipo_documento = ?,
          numero_documento = ?,
          departamento_codigo = ?,
          ciudad_codigo = ?,
          telefono = ?,
          email = ?,
          genero = ?,
          profesion_manual = ?,
          nivel_academico_fk = ?,
          disponibilidad_fk = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `)
      .bind(
        input.tipo_documento,
        input.numero_documento,
        input.departamento_codigo,
        input.ciudad_codigo,
        input.telefono,
        email,
        input.genero,
        input.profesion_manual,
        input.nivel_academico_fk,
        input.disponibilidad_fk,
        row.candidate_id,
      ),
    db.prepare("DELETE FROM candidatos_cargo WHERE candidato_fk = ?").bind(row.candidate_id),
    ...cargoIds.map((cargoId) =>
      db
        .prepare("INSERT INTO candidatos_cargo (candidato_fk, cargo_fk) VALUES (?, ?)")
        .bind(row.candidate_id, cargoId),
    ),
    db.prepare("DELETE FROM candidatos_cuoc WHERE candidato_fk = ?").bind(row.candidate_id),
    ...profesiones.map((prof) =>
      db
        .prepare("INSERT OR IGNORE INTO candidatos_cuoc (candidato_fk, codigo, nombre, denominacion) VALUES (?, ?, ?, ?)")
        .bind(row.candidate_id, prof.codigo, prof.nombre, prof.denominacion),
    ),
    invitationCompletedNotificationStatement(db, row.id, row.candidate_id),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    await db
      .prepare("UPDATE invitaciones SET estado = 'active', used_at = NULL WHERE id = ?")
      .bind(row.id)
      .run()
      .catch(() => undefined);
    throw error;
  }

  return { candidateId: row.candidate_id };
}

export async function completeRegistrationInvitation(
  token: string,
  input: RegistrationInvitationInput,
  cvObjectKey: string | null = null,
): Promise<{ candidateId: number }> {
  const db = await getDatabase();
  const tokenHash = await hashToken(token);
  const row = await db
    .prepare(`
      SELECT
        id, tipo, estado, expires_at, used_at,
        max_usos, usos, sin_vencimiento, creado_por_usuario_fk, propietario_psicologa_fk
      FROM invitaciones
      WHERE token_hash = ?
      LIMIT 1
    `)
    .bind(tokenHash)
    .first<{
      id: number;
      tipo: string;
      estado: string;
      expires_at: string;
      used_at: string | null;
      max_usos: number | null;
      usos: number;
      sin_vencimiento: number;
      creado_por_usuario_fk: number | null;
      propietario_psicologa_fk: number | null;
    }>();

  if (!row) throw new InvitationUnavailableError("not_found");
  const isOpenLink = row.tipo === INVITATION_TYPE_OPEN_REGISTER;
  if (row.tipo !== INVITATION_TYPE_REGISTER && !isOpenLink) {
    throw new InvitationUnavailableError("unavailable");
  }
  if (stateOf(row) !== "active") throw new InvitationUnavailableError("unavailable");

  const { cargoIds } = await assertInvitationCatalogs(db, input);
  const profesiones = resolveCuocSelections(input.profesiones_cuoc ?? []);
  const requestedCuoc = [...new Set((input.profesiones_cuoc ?? []).map((p) => String(p.codigo ?? "").trim()).filter(Boolean))];
  if (requestedCuoc.length !== profesiones.length) {
    throw new InvitationReferenceError("Una o más profesiones CUOC seleccionadas ya no son válidas");
  }

  let ownerId = row.propietario_psicologa_fk ?? null;
  if (ownerId !== null) {
    const ok = await assertActivePsychologistOwner(db, ownerId);
    if (!ok) {
      ownerId = null;
    }
  }

  const email = input.email.trim().toLowerCase();
  if (await candidateEmailTaken(db, email, ownerId)) {
    throw new InvitationConflictError("Ya existe un aspirante con ese correo para esta psicóloga");
  }

  if (
    await candidateDocumentTaken(db, input.tipo_documento, input.numero_documento, ownerId)
  ) {
    throw new InvitationConflictError(
      "Ya existe un aspirante con ese documento para esta psicóloga",
    );
  }

  // El cupo (o el enlace de un solo uso) se reclama de forma atómica antes de
  // escribir, para que dos envíos simultáneos no superen el límite ni
  // reutilicen el mismo enlace.
  const claim = isOpenLink
    ? await db
        .prepare(`
          UPDATE invitaciones
          SET usos = usos + 1
          WHERE id = ? AND tipo = ? AND estado = 'active'
            AND max_usos IS NOT NULL AND usos < max_usos
            AND (sin_vencimiento = 1 OR datetime(expires_at) > datetime('now'))
        `)
        .bind(row.id, INVITATION_TYPE_OPEN_REGISTER)
        .run()
    : await db
        .prepare(`
          UPDATE invitaciones
          SET estado = 'used', used_at = CURRENT_TIMESTAMP
          WHERE id = ? AND estado = 'active' AND used_at IS NULL
            AND datetime(expires_at) > datetime('now')
        `)
        .bind(row.id)
        .run();

  if ((claim.meta.changes ?? 0) !== 1) {
    throw new InvitationUnavailableError("unavailable");
  }

  let candidateId: number | null = null;
  try {
    const insert = await db
      .prepare(`
        INSERT INTO candidatos (
          nombres, apellidos, tipo_documento, numero_documento, departamento_codigo, ciudad_codigo,
          fecha_nacimiento, genero, profesion_manual, telefono, email,
          nivel_academico_fk, disponibilidad_fk, referido_por,
          observacion_cand, notas, creado_por_usuario_fk, propietario_psicologa_fk,
          cv_object_key
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        input.nombres,
        input.apellidos,
        input.tipo_documento,
        input.numero_documento,
        input.departamento_codigo,
        input.ciudad_codigo,
        input.fecha_nacimiento,
        input.genero,
        input.profesion_manual,
        input.telefono,
        email,
        input.nivel_academico_fk,
        input.disponibilidad_fk,
        input.referido_por,
        input.observacion_cand,
        input.notas,
        row.creado_por_usuario_fk,
        ownerId,
        cvObjectKey,
      )
      .run();

    candidateId = Number(insert.meta.last_row_id);
    if (!Number.isFinite(candidateId) || candidateId <= 0) {
      throw new Error("No se pudo recuperar el ID del candidato creado");
    }

    const statements: D1PreparedStatement[] = [
      isOpenLink
        ? db
            .prepare("INSERT INTO invitaciones_usos (invitacion_fk, candidato_fk) VALUES (?, ?)")
            .bind(row.id, candidateId)
        : db
            .prepare("UPDATE invitaciones SET candidato_fk = ? WHERE id = ?")
            .bind(candidateId, row.id),
      ...cargoIds.map((cargoId) =>
        db.prepare("INSERT INTO candidatos_cargo (candidato_fk, cargo_fk) VALUES (?, ?)").bind(candidateId, cargoId),
      ),
      ...profesiones.map((prof) =>
        db
          .prepare("INSERT OR IGNORE INTO candidatos_cuoc (candidato_fk, codigo, nombre, denominacion) VALUES (?, ?, ?, ?)")
          .bind(candidateId, prof.codigo, prof.nombre, prof.denominacion),
      ),
      isOpenLink
        ? openInvitationCompletedNotificationStatement(db, row.id, candidateId)
        : invitationCompletedNotificationStatement(db, row.id, candidateId),
    ];

    await db.batch(statements);
    return { candidateId };
  } catch (error) {
    if (candidateId) {
      await db.prepare("DELETE FROM candidatos WHERE id = ?").bind(candidateId).run().catch(() => undefined);
    }
    if (isOpenLink) {
      await db
        .prepare("UPDATE invitaciones SET usos = MAX(usos - 1, 0) WHERE id = ? AND tipo = ?")
        .bind(row.id, INVITATION_TYPE_OPEN_REGISTER)
        .run()
        .catch(() => undefined);
    } else {
      await db
        .prepare("UPDATE invitaciones SET estado = 'active', used_at = NULL, candidato_fk = NULL WHERE id = ?")
        .bind(row.id)
        .run()
        .catch(() => undefined);
    }
    throw error;
  }
}
