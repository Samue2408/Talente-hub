import { hashToken } from "@/lib/auth/session";
import { candidateListScope, type AuthContext } from "@/lib/auth/auth";
import { getDatabase } from "@/lib/db/client";
import { candidateEmailTaken, catalogIdsExist } from "@/lib/db/candidates";

const INVITATION_TYPE = "Actualizacion";
const DAY_MS = 24 * 60 * 60 * 1000;

export const INVITATION_EXPIRATION_DAYS = [7, 14, 30] as const;
export type InvitationExpirationDays =
  (typeof INVITATION_EXPIRATION_DAYS)[number];

export type InvitationState = "active" | "used" | "revoked" | "expired";

export type CandidateInvitation = {
  id: number;
  tipo: string;
  estado: InvitationState;
  expires_at: string;
  used_at: string | null;
};

export type InvitationUpdateInput = {
  telefono: string;
  email: string;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  cargos: number[];
  tags: number[];
};

export type InvitationFormCandidate = {
  id: number;
  nombres: string;
  apellidos: string;
  telefono: string;
  email: string;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  cargos: number[];
  tags: number[];
};

export type InvitationLookup =
  | {
      status: "ok";
      invitationId: number;
      candidate: InvitationFormCandidate;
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
};

function stateOf(row: InvitationStateRow, now = Date.now()): InvitationState {
  if (row.used_at !== null || row.estado === "used") return "used";
  if (row.estado === "revoked") return "revoked";
  if (Date.parse(row.expires_at) <= now) return "expired";
  return "active";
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
      INSERT INTO invitaciones (candidato_fk, token_hash, estado, tipo, expires_at)
      VALUES (?, ?, 'active', ?, ?)
    `)
    .bind(candidateId, tokenHash, INVITATION_TYPE, expiresAt)
    .run();

  const invitationId = result.meta.last_row_id;
  if (!invitationId) {
    throw new Error("No se pudo recuperar el ID de la invitación");
  }

  return {
    token,
    invitation: {
      id: invitationId,
      tipo: INVITATION_TYPE,
      estado: "active",
      expires_at: expiresAt,
      used_at: null,
    },
  };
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
        i.estado,
        i.expires_at,
        i.used_at,
        c.id AS candidate_id,
        c.nombres,
        c.apellidos,
        c.telefono,
        c.email,
        c.nivel_academico_fk,
        c.disponibilidad_fk
      FROM invitaciones i
      INNER JOIN candidatos c ON c.id = i.candidato_fk
      WHERE i.token_hash = ?
      LIMIT 1
    `)
    .bind(tokenHash)
    .first<{
      id: number;
      estado: string;
      expires_at: string;
      used_at: string | null;
      candidate_id: number;
      nombres: string;
      apellidos: string;
      telefono: string;
      email: string;
      nivel_academico_fk: number;
      disponibilidad_fk: number;
    }>();

  if (!row) return { status: "not_found" };

  const state = stateOf(row);
  if (state !== "active") return { status: state };

  const [cargos, tags] = await Promise.all([
    db
      .prepare("SELECT cargo_fk AS id FROM candidatos_cargo WHERE candidato_fk = ?")
      .bind(row.candidate_id)
      .all<{ id: number }>(),
    db
      .prepare("SELECT tag_fk AS id FROM candidatos_tag WHERE candidato_fk = ?")
      .bind(row.candidate_id)
      .all<{ id: number }>(),
  ]);

  return {
    status: "ok",
    invitationId: row.id,
    candidate: {
      id: row.candidate_id,
      nombres: row.nombres,
      apellidos: row.apellidos,
      telefono: row.telefono,
      email: row.email,
      nivel_academico_fk: row.nivel_academico_fk,
      disponibilidad_fk: row.disponibilidad_fk,
      cargos: cargos.results.map((item) => item.id),
      tags: tags.results.map((item) => item.id),
    },
  };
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
      estado: string;
      expires_at: string;
      used_at: string | null;
      candidate_id: number;
      propietario_psicologa_fk: number | null;
    }>();

  if (!row) throw new InvitationUnavailableError("not_found");
  if (stateOf(row) !== "active") throw new InvitationUnavailableError("unavailable");

  const cargoIds = [...new Set(input.cargos)];
  const tagIds = [...new Set(input.tags)];
  const [validLevel, validAvailability, validJobs, validTags] = await Promise.all([
    catalogIdsExist(db, "nivel_academico", [input.nivel_academico_fk]),
    catalogIdsExist(db, "disponibilidades", [input.disponibilidad_fk]),
    catalogIdsExist(db, "cargos", cargoIds),
    catalogIdsExist(db, "tags", tagIds),
  ]);

  if (!validLevel || !validAvailability || !validJobs || !validTags) {
    throw new InvitationReferenceError(
      "Uno o más valores seleccionados ya no son válidos",
    );
  }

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

  const statements = [
    db
      .prepare(`
        UPDATE candidatos SET
          telefono = ?,
          email = ?,
          nivel_academico_fk = ?,
          disponibilidad_fk = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `)
      .bind(
        input.telefono,
        email,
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
    db.prepare("DELETE FROM candidatos_tag WHERE candidato_fk = ?").bind(row.candidate_id),
    ...tagIds.map((tagId) =>
      db
        .prepare("INSERT INTO candidatos_tag (candidato_fk, tag_fk) VALUES (?, ?)")
        .bind(row.candidate_id, tagId),
    ),
  ];

  try {
    await db.batch(statements);
  } catch (error) {
    // Si la escritura falla, se devuelve el enlace a su estado anterior.
    await db
      .prepare("UPDATE invitaciones SET estado = 'active', used_at = NULL WHERE id = ?")
      .bind(row.id)
      .run()
      .catch(() => undefined);
    throw error;
  }

  return { candidateId: row.candidate_id };
}
