import {
  AuthorizationError,
  candidateListScope,
  type AuthContext,
} from "@/lib/auth/auth";
import type { CandidateGender } from "@/lib/candidate-profile";
import type { DocumentTypeCode } from "@/lib/candidate-catalogs";
import { getDatabase } from "@/lib/db/client";
import { resolveCuocSelections } from "@/lib/cuoc";

export type CandidateListItem = {
  id: number;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  genero: CandidateGender | null;
  profesion_manual: string | null;
  email: string;
  disponibilidad: string | null;
  referido_por: string | null;
  cargos: string;
  profesiones: string[];
  has_cv: number;
  propietario_psicologa_fk: number | null;
  propietario_nombre: string | null;
};

export type CandidateDashboardMetrics = {
  total: number;
  availableImmediately: number;
  pendingUpdate: number;
};

export type CandidateAdminDashboardMetrics = {
  total: number;
  unassigned: number;
  psychologistWorkload: Array<{
    id: number;
    nombre: string;
    candidateCount: number;
  }>;
};

export type CandidateCatalogItem = {
  id: number;
  nombre: string;
};

export type CandidatePsychologistOption = {
  id: number;
  nombres: string;
  apellidos: string;
};

export type CandidateCatalogs = {
  nivelesAcademicos: CandidateCatalogItem[];
  disponibilidades: CandidateCatalogItem[];
  cargos: CandidateCatalogItem[];
  tags: CandidateCatalogItem[];
  psicologas: CandidatePsychologistOption[];
};

export type CandidateCuocItem = {
  codigo: string;
  nombre: string;
  denominacion: string | null;
};

export type CreateCandidateInput = {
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
  tags: number[];
  profesiones_cuoc?: Array<{ codigo: string; denominacion?: string | null }>;
  propietario_psicologa_fk?: number | null;
};

export type UpdateCandidateInput = Omit<CreateCandidateInput, "propietario_psicologa_fk">;

export type CandidateDetail = {
  id: number;
  nombres: string;
  apellidos: string;
  tipo_documento: DocumentTypeCode | null;
  numero_documento: string | null;
  departamento_codigo: string | null;
  ciudad_codigo: string | null;
  fecha_nacimiento: string;
  genero: CandidateGender | null;
  profesion_manual: string | null;
  telefono: string;
  email: string;
  nivel_academico_fk: number;
  nivel_academico: string;
  disponibilidad_fk: number;
  disponibilidad: string;
  referido_por: string | null;
  observacion_cand: string | null;
  notas: string | null;
  cv_object_key: string | null;
  created_at: string;
  updated_at: string;
  creado_por_usuario_fk: number | null;
  creado_por_nombre: string | null;
  propietario_psicologa_fk: number | null;
  propietario_nombre: string | null;
  cargos: CandidateCatalogItem[];
  tags: CandidateCatalogItem[];
  profesiones_cuoc: CandidateCuocItem[];
};

export class CandidateReferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateReferenceError";
  }
}

export class CandidateConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateConflictError";
  }
}

export async function getCandidateCatalogs(
  auth: AuthContext,
): Promise<CandidateCatalogs> {
  const db = await getDatabase();
  const psychologists =
    auth.user.role === "SUPERADMIN"
      ? listActivePsychologists()
      : Promise.resolve([]);

  const [levels, availabilities, jobs, tags, activePsychologists] = await Promise.all([
    db.prepare("SELECT id, nombre FROM nivel_academico ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM disponibilidades ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM cargos ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM tags ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    psychologists,
  ]);

  return {
    nivelesAcademicos: levels.results,
    disponibilidades: availabilities.results,
    cargos: jobs.results,
    tags: tags.results,
    psicologas: activePsychologists,
  };
}

export async function listActivePsychologists(): Promise<CandidatePsychologistOption[]> {
  const db = await getDatabase();
  const result = await db
    .prepare(`
      SELECT u.id, u.nombres, u.apellidos
      FROM usuarios u
      INNER JOIN roles r ON r.id = u.rol_fk
      WHERE r.nombre = 'PSICOLOGA' AND u.activo = 1
      ORDER BY u.nombres COLLATE NOCASE, u.apellidos COLLATE NOCASE
    `)
    .all<CandidatePsychologistOption>();

  return result.results;
}

export type PublicCandidateCatalogs = Omit<CandidateCatalogs, "psicologas">;

/**
 * Catálogos necesarios para el formulario público de invitaciones.
 * No incluye psicólogas ni ningún dato de aspirantes.
 */
export async function getPublicCatalogs(): Promise<PublicCandidateCatalogs> {
  const db = await getDatabase();
  const [levels, availabilities, jobs, tags] = await Promise.all([
    db.prepare("SELECT id, nombre FROM nivel_academico ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM disponibilidades ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM cargos ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM tags ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
  ]);

  return {
    nivelesAcademicos: levels.results,
    disponibilidades: availabilities.results,
    cargos: jobs.results,
    tags: tags.results,
  };
}

export async function catalogIdsExist(
  db: D1Database,
  table: "nivel_academico" | "disponibilidades" | "cargos" | "tags",
  ids: number[],
): Promise<boolean> {
  if (ids.length === 0) return true;

  const placeholders = ids.map(() => "?").join(", ");
  const result = await db
    .prepare(`SELECT id FROM ${table} WHERE id IN (${placeholders})`)
    .bind(...ids)
    .all<{ id: number }>();

  return result.results.length === ids.length;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function candidateEmailTaken(
  db: D1Database,
  email: string,
  ownerId: number | null,
  excludeId?: number,
): Promise<boolean> {
  const conditions = ["lower(email) = ?"];
  const params: (string | number)[] = [normalizeEmail(email)];

  if (ownerId === null) {
    conditions.push("propietario_psicologa_fk IS NULL");
  } else {
    conditions.push("propietario_psicologa_fk = ?");
    params.push(ownerId);
  }

  if (excludeId !== undefined) {
    conditions.push("id != ?");
    params.push(excludeId);
  }

  const result = await db
    .prepare(`SELECT id FROM candidatos WHERE ${conditions.join(" AND ")} LIMIT 1`)
    .bind(...params)
    .first<{ id: number }>();

  return Boolean(result);
}

export async function candidateDocumentTaken(
  db: D1Database,
  tipoDocumento: string,
  numeroDocumento: string,
  ownerId: number | null,
  excludeId?: number,
): Promise<boolean> {
  const conditions = ["tipo_documento = ?", "numero_documento = ?"];
  const params: (string | number)[] = [tipoDocumento, numeroDocumento.trim().toUpperCase()];

  if (ownerId === null) {
    conditions.push("propietario_psicologa_fk IS NULL");
  } else {
    conditions.push("propietario_psicologa_fk = ?");
    params.push(ownerId);
  }

  if (excludeId !== undefined) {
    conditions.push("id != ?");
    params.push(excludeId);
  }

  const result = await db
    .prepare(`SELECT id FROM candidatos WHERE ${conditions.join(" AND ")} LIMIT 1`)
    .bind(...params)
    .first<{ id: number }>();

  return Boolean(result);
}

async function assertCatalogSelections(
  db: D1Database,
  input: UpdateCandidateInput,
): Promise<{ cargoIds: number[]; tagIds: number[]; profesiones: CandidateCuocItem[] }> {
  const cargoIds = [...new Set(input.cargos)];
  const tagIds = [...new Set(input.tags)];
  const profesiones = resolveCuocSelections(input.profesiones_cuoc ?? []);
  const [validLevel, validAvailability, validJobs, validTags] = await Promise.all([
    catalogIdsExist(db, "nivel_academico", [input.nivel_academico_fk]),
    catalogIdsExist(db, "disponibilidades", [input.disponibilidad_fk]),
    catalogIdsExist(db, "cargos", cargoIds),
    catalogIdsExist(db, "tags", tagIds),
  ]);

  if (!validLevel || !validAvailability || !validJobs || !validTags) {
    throw new CandidateReferenceError("Uno o más valores de catálogo ya no son válidos");
  }

  const requested = [...new Set((input.profesiones_cuoc ?? []).map((p) => String(p.codigo ?? "").trim()).filter(Boolean))];
  if (requested.length !== profesiones.length) {
    throw new CandidateReferenceError("Una o más profesiones CUOC seleccionadas ya no son válidas");
  }

  return { cargoIds, tagIds, profesiones };
}

export async function createCandidate(
  auth: AuthContext,
  input: CreateCandidateInput,
): Promise<number> {
  const db = await getDatabase();
  const { cargoIds, tagIds, profesiones } = await assertCatalogSelections(db, input);

  let ownerId: number | null;
  if (auth.user.role === "PSICOLOGA") {
    ownerId = auth.user.id;
  } else {
    ownerId = input.propietario_psicologa_fk ?? null;
    if (ownerId !== null) {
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

      if (!owner) {
        throw new CandidateReferenceError("La propietaria seleccionada no es una psicóloga válida");
      }
    }
  }

  if (await candidateEmailTaken(db, input.email, ownerId)) {
    throw new CandidateConflictError(
      "Ya existe un aspirante con ese correo para esta psicóloga",
    );
  }

  if (
    await candidateDocumentTaken(
      db,
      input.tipo_documento,
      input.numero_documento,
      ownerId,
    )
  ) {
    throw new CandidateConflictError(
      "Ya existe un aspirante con ese documento para esta psicóloga",
    );
  }

  const statements = [
    db.prepare(`
      INSERT INTO candidatos (
        nombres,
        apellidos,
        tipo_documento,
        numero_documento,
        departamento_codigo,
        ciudad_codigo,
        fecha_nacimiento,
        genero,
        profesion_manual,
        telefono,
        email,
        nivel_academico_fk,
        disponibilidad_fk,
        referido_por,
        observacion_cand,
        notas,
        creado_por_usuario_fk,
        propietario_psicologa_fk
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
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
      normalizeEmail(input.email),
      input.nivel_academico_fk,
      input.disponibilidad_fk,
      input.referido_por,
      input.observacion_cand,
      input.notas,
      auth.user.id,
      ownerId,
    ),
  ];

  // D1 batch runs sequentially as a transaction, so MAX(id) stays on this new row.
  for (const cargoId of cargoIds) {
    statements.push(db.prepare(`
      INSERT INTO candidatos_cargo (candidato_fk, cargo_fk)
      SELECT MAX(id), ? FROM candidatos
    `).bind(cargoId));
  }

  for (const tagId of tagIds) {
    statements.push(db.prepare(`
      INSERT INTO candidatos_tag (candidato_fk, tag_fk)
      SELECT MAX(id), ? FROM candidatos
    `).bind(tagId));
  }

  for (const profesion of profesiones) {
    statements.push(db.prepare(`
      INSERT INTO candidatos_cuoc (candidato_fk, codigo, nombre, denominacion)
      SELECT MAX(id), ?, ?, ? FROM candidatos
    `).bind(profesion.codigo, profesion.nombre, profesion.denominacion));
  }

  const results = await db.batch(statements);
  const candidateId = results[0]?.meta.last_row_id;
  if (!candidateId) {
    throw new Error("No se pudo recuperar el ID del candidato creado");
  }

  return candidateId;
}

export async function updateCandidate(
  auth: AuthContext,
  candidateId: number,
  input: UpdateCandidateInput,
): Promise<boolean> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const existing = await db
    .prepare(`
      SELECT c.id, c.propietario_psicologa_fk
      FROM candidatos c
      WHERE c.id = ? AND ${scope.whereSql}
      LIMIT 1
    `)
    .bind(candidateId, ...scope.params)
    .first<{ id: number; propietario_psicologa_fk: number | null }>();

  if (!existing) return false;

  if (await candidateEmailTaken(db, input.email, existing.propietario_psicologa_fk, candidateId)) {
    throw new CandidateConflictError(
      "Ya existe un aspirante con ese correo para esta psicóloga",
    );
  }

  if (
    await candidateDocumentTaken(
      db,
      input.tipo_documento,
      input.numero_documento,
      existing.propietario_psicologa_fk,
      candidateId,
    )
  ) {
    throw new CandidateConflictError(
      "Ya existe un aspirante con ese documento para esta psicóloga",
    );
  }

  const { cargoIds, tagIds, profesiones } = await assertCatalogSelections(db, input);

  const statements = [
    db.prepare(`
      UPDATE candidatos SET
        nombres = ?,
        apellidos = ?,
        tipo_documento = ?,
        numero_documento = ?,
        departamento_codigo = ?,
        ciudad_codigo = ?,
        fecha_nacimiento = ?,
        genero = ?,
        profesion_manual = ?,
        telefono = ?,
        email = ?,
        nivel_academico_fk = ?,
        disponibilidad_fk = ?,
        referido_por = ?,
        observacion_cand = ?,
        notas = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(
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
      normalizeEmail(input.email),
      input.nivel_academico_fk,
      input.disponibilidad_fk,
      input.referido_por,
      input.observacion_cand,
      input.notas,
      candidateId,
    ),
    db.prepare("DELETE FROM candidatos_cargo WHERE candidato_fk = ?").bind(candidateId),
    ...cargoIds.map((cargoId) =>
      db
        .prepare("INSERT INTO candidatos_cargo (candidato_fk, cargo_fk) VALUES (?, ?)")
        .bind(candidateId, cargoId),
    ),
    db.prepare("DELETE FROM candidatos_tag WHERE candidato_fk = ?").bind(candidateId),
    ...tagIds.map((tagId) =>
      db
        .prepare("INSERT INTO candidatos_tag (candidato_fk, tag_fk) VALUES (?, ?)")
        .bind(candidateId, tagId),
    ),
    db.prepare("DELETE FROM candidatos_cuoc WHERE candidato_fk = ?").bind(candidateId),
    ...profesiones.map((prof) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO candidatos_cuoc (candidato_fk, codigo, nombre, denominacion) VALUES (?, ?, ?, ?)",
        )
        .bind(candidateId, prof.codigo, prof.nombre, prof.denominacion),
    ),
  ];

  await db.batch(statements);
  return true;
}

export async function updateCandidateOwner(
  auth: AuthContext,
  candidateId: number,
  ownerId: number | null,
): Promise<boolean> {
  if (auth.user.role !== "SUPERADMIN") {
    throw new AuthorizationError(403, "Solo un administrador puede asignar aspirantes");
  }

  const db = await getDatabase();
  const candidate = await db
    .prepare(
      "SELECT id, email, tipo_documento, numero_documento FROM candidatos WHERE id = ? LIMIT 1",
    )
    .bind(candidateId)
    .first<{
      id: number;
      email: string;
      tipo_documento: string | null;
      numero_documento: string | null;
    }>();

  if (!candidate) return false;

  if (ownerId !== null) {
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

    if (!owner) {
      throw new CandidateReferenceError(
        "La propietaria seleccionada no es una psicóloga activa",
      );
    }
  }

  // Transferir conserva el creador, la hoja de vida y el resto de los datos,
  // pero el correo sigue siendo único dentro de los aspirantes de la propietaria.
  if (await candidateEmailTaken(db, candidate.email, ownerId, candidateId)) {
    throw new CandidateConflictError(
      "Esa psicóloga ya tiene un aspirante con este correo",
    );
  }

  if (
    candidate.tipo_documento &&
    candidate.numero_documento &&
    (await candidateDocumentTaken(
      db,
      candidate.tipo_documento,
      candidate.numero_documento,
      ownerId,
      candidateId,
    ))
  ) {
    throw new CandidateConflictError(
      "Esa psicóloga ya tiene un aspirante con este documento",
    );
  }

  await db
    .prepare(`
      UPDATE candidatos
      SET propietario_psicologa_fk = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .bind(ownerId, candidateId)
    .run();

  return true;
}

export type CandidateCvRecord = {
  id: number;
  cv_object_key: string | null;
};

export async function getCandidateCvRecord(
  auth: AuthContext,
  candidateId: number,
): Promise<CandidateCvRecord | null> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  return db
    .prepare(`
      SELECT c.id, c.cv_object_key
      FROM candidatos c
      WHERE c.id = ? AND ${scope.whereSql}
      LIMIT 1
    `)
    .bind(candidateId, ...scope.params)
    .first<CandidateCvRecord>();
}

export async function setCandidateCvKey(candidateId: number, key: string): Promise<void> {
  const db = await getDatabase();
  await db
    .prepare(`
      UPDATE candidatos
      SET cv_object_key = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .bind(key, candidateId)
    .run();
}

export async function clearCandidateCvKey(candidateId: number): Promise<void> {
  const db = await getDatabase();
  await db
    .prepare(`
      UPDATE candidatos
      SET cv_object_key = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .bind(candidateId)
    .run();
}

type CandidateDetailRow = Omit<
  CandidateDetail,
  "cargos" | "tags" | "profesiones_cuoc"
>;

export async function getCandidateDetail(
  auth: AuthContext,
  candidateId: number,
): Promise<CandidateDetail | null> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const candidate = await db
    .prepare(`
      SELECT
        c.id,
        c.nombres,
        c.apellidos,
        c.tipo_documento,
        c.numero_documento,
        c.departamento_codigo,
        c.ciudad_codigo,
        c.fecha_nacimiento,
        c.genero,
        c.profesion_manual,
        c.telefono,
        c.email,
        c.nivel_academico_fk,
        COALESCE(na.nombre, '') AS nivel_academico,
        c.disponibilidad_fk,
        COALESCE(d.nombre, '') AS disponibilidad,
        c.referido_por,
        c.observacion_cand,
        c.notas,
        c.cv_object_key,
        c.created_at,
        c.updated_at,
        c.creado_por_usuario_fk,
        NULLIF(
          TRIM(COALESCE(creador.nombres, '') || ' ' || COALESCE(creador.apellidos, '')),
          ''
        ) AS creado_por_nombre,
        c.propietario_psicologa_fk,
        NULLIF(
          TRIM(COALESCE(propietaria.nombres, '') || ' ' || COALESCE(propietaria.apellidos, '')),
          ''
        ) AS propietario_nombre
      FROM candidatos c
      LEFT JOIN nivel_academico na ON na.id = c.nivel_academico_fk
      LEFT JOIN disponibilidades d ON d.id = c.disponibilidad_fk
      LEFT JOIN usuarios creador ON creador.id = c.creado_por_usuario_fk
      LEFT JOIN usuarios propietaria ON propietaria.id = c.propietario_psicologa_fk
      WHERE c.id = ? AND ${scope.whereSql}
      LIMIT 1
    `)
    .bind(candidateId, ...scope.params)
    .first<CandidateDetailRow>();

  if (!candidate) return null;

  const [cargos, tags, profesionesCuoc] = await Promise.all([
    db
      .prepare(`
        SELECT ca.id, ca.nombre
        FROM candidatos_cargo cc
        INNER JOIN cargos ca ON ca.id = cc.cargo_fk
        WHERE cc.candidato_fk = ?
        ORDER BY ca.nombre COLLATE NOCASE
      `)
      .bind(candidateId)
      .all<CandidateCatalogItem>(),
    db
      .prepare(`
        SELECT t.id, t.nombre
        FROM candidatos_tag ct
        INNER JOIN tags t ON t.id = ct.tag_fk
        WHERE ct.candidato_fk = ?
        ORDER BY t.nombre COLLATE NOCASE
      `)
      .bind(candidateId)
      .all<CandidateCatalogItem>(),
    db
      .prepare(`
        SELECT codigo, nombre, denominacion
        FROM candidatos_cuoc
        WHERE candidato_fk = ?
        ORDER BY nombre COLLATE NOCASE, codigo
      `)
      .bind(candidateId)
      .all<CandidateCuocItem>(),
  ]);

  return {
    ...candidate,
    cargos: cargos.results,
    tags: tags.results,
    profesiones_cuoc: profesionesCuoc.results,
  };
}

export async function countCandidates(auth: AuthContext): Promise<number> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const result = await db
    .prepare(`SELECT COUNT(*) AS total FROM candidatos c WHERE ${scope.whereSql}`)
    .bind(...scope.params)
    .first<{ total: number }>();

  return result?.total ?? 0;
}

export async function getCandidateAdminDashboardMetrics(
  auth: AuthContext,
): Promise<CandidateAdminDashboardMetrics> {
  if (auth.user.role !== "SUPERADMIN") {
    throw new AuthorizationError(403, "Solo un administrador puede consultar este resumen");
  }

  const db = await getDatabase();
  const [counts, workload] = await Promise.all([
    db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          COALESCE(SUM(
            CASE WHEN c.propietario_psicologa_fk IS NULL THEN 1 ELSE 0 END
          ), 0) AS unassigned
        FROM candidatos c
      `)
      .first<{ total: number; unassigned: number }>(),
    db
      .prepare(`
        SELECT
          u.id,
          TRIM(COALESCE(u.nombres, '') || ' ' || COALESCE(u.apellidos, '')) AS nombre,
          COUNT(c.id) AS candidate_count
        FROM usuarios u
        INNER JOIN roles r ON r.id = u.rol_fk AND r.nombre = 'PSICOLOGA'
        LEFT JOIN candidatos c ON c.propietario_psicologa_fk = u.id
        WHERE u.activo = 1
        GROUP BY u.id, u.nombres, u.apellidos
        ORDER BY candidate_count DESC, u.nombres COLLATE NOCASE, u.apellidos COLLATE NOCASE
      `)
      .all<{ id: number; nombre: string; candidate_count: number }>(),
  ]);

  return {
    total: counts?.total ?? 0,
    unassigned: counts?.unassigned ?? 0,
    psychologistWorkload: workload.results.map((item) => ({
      id: item.id,
      nombre: item.nombre,
      candidateCount: item.candidate_count,
    })),
  };
}

export async function getCandidateDashboardMetrics(
  auth: AuthContext,
): Promise<CandidateDashboardMetrics> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const result = await db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(
          CASE WHEN d.nombre = ? THEN 1 ELSE 0 END
        ), 0) AS available_immediately,
        COALESCE(SUM(
          CASE
            WHEN julianday(c.updated_at) < julianday('now', '-12 months') THEN 1
            ELSE 0
          END
        ), 0) AS pending_update
      FROM candidatos c
      LEFT JOIN disponibilidades d ON d.id = c.disponibilidad_fk
      WHERE ${scope.whereSql}
    `)
    .bind("Disponible inmediatamente", ...scope.params)
    .first<{
      total: number;
      available_immediately: number;
      pending_update: number;
    }>();

  return {
    total: result?.total ?? 0,
    availableImmediately: result?.available_immediately ?? 0,
    pendingUpdate: result?.pending_update ?? 0,
  };
}

export async function listCandidates(
  auth: AuthContext,
  limit?: number,
): Promise<CandidateListItem[]> {
  const db = await getDatabase();
  const scope = candidateListScope(auth);
  const limitSql = limit === undefined ? "" : "LIMIT ?";
  const params = limit === undefined ? scope.params : [...scope.params, limit];
  const result = await db
    .prepare(
      `
        SELECT
          c.id,
          c.nombres,
          c.apellidos,
          c.fecha_nacimiento,
          c.genero,
          c.profesion_manual,
          c.email,
          d.nombre AS disponibilidad,
          c.referido_por,
          COALESCE((
            SELECT GROUP_CONCAT(nombre, ', ')
            FROM (
              SELECT DISTINCT ca.nombre
              FROM candidatos_cargo cc
              INNER JOIN cargos ca ON ca.id = cc.cargo_fk
              WHERE cc.candidato_fk = c.id
              ORDER BY ca.nombre COLLATE NOCASE
            )
          ), '') AS cargos,
          CASE
            WHEN c.cv_object_key IS NOT NULL AND c.cv_object_key != '' THEN 1
            ELSE 0
          END AS has_cv,
          c.propietario_psicologa_fk,
          NULLIF(
            TRIM(COALESCE(propietaria.nombres, '') || ' ' || COALESCE(propietaria.apellidos, '')),
            ''
          ) AS propietario_nombre
        FROM candidatos c
        LEFT JOIN disponibilidades d ON d.id = c.disponibilidad_fk
        LEFT JOIN usuarios propietaria ON propietaria.id = c.propietario_psicologa_fk
        WHERE ${scope.whereSql}
        ORDER BY c.created_at DESC, c.id DESC
        ${limitSql}
      `,
    )
    .bind(...params)
    .all<Omit<CandidateListItem, "profesiones">>();

  const rows = result.results;
  if (rows.length === 0) return [] as CandidateListItem[];

  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(", ");
  const profs = await db
    .prepare(
      `SELECT candidato_fk, nombre, denominacion
       FROM candidatos_cuoc
       WHERE candidato_fk IN (${placeholders})
       ORDER BY nombre COLLATE NOCASE, denominacion COLLATE NOCASE`,
    )
    .bind(...ids)
    .all<{ candidato_fk: number; nombre: string; denominacion: string | null }>();

  const byCandidate = new Map<number, string[]>();
  for (const p of profs.results) {
    const label = p.denominacion ? `${p.nombre} (${p.denominacion})` : p.nombre;
    const list = byCandidate.get(p.candidato_fk) ?? [];
    list.push(label);
    byCandidate.set(p.candidato_fk, list);
  }

  return rows.map((row) => ({
    ...row,
    profesiones: byCandidate.get(row.id) ?? [],
  }));
}
