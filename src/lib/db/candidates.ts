import { getCloudflareContext } from "@opennextjs/cloudflare";
import { candidateListScope, type AuthContext } from "@/lib/auth/auth";

export type CandidateListItem = {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  disponibilidad: string | null;
  referido_por: string | null;
  cargos: string;
  has_cv: number;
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

export type CreateCandidateInput = {
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  telefono: string;
  email: string;
  nivel_academico_fk: number;
  disponibilidad_fk: number;
  referido_por: string | null;
  observacion_cand: string | null;
  notas: string | null;
  cargos: number[];
  tags: number[];
  propietario_psicologa_fk?: number | null;
};

export class CandidateReferenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateReferenceError";
  }
}

async function getDatabase() {
  const { env } = await getCloudflareContext();
  return (env as CloudflareEnv).DB;
}

export async function getCandidateCatalogs(
  auth: AuthContext,
): Promise<CandidateCatalogs> {
  const db = await getDatabase();
  const psychologistsQuery = auth.user.role === "SUPERADMIN"
    ? db.prepare(`
        SELECT u.id, u.nombres, u.apellidos
        FROM usuarios u
        INNER JOIN roles r ON r.id = u.rol_fk
        WHERE r.nombre = 'PSICOLOGA'
        ORDER BY u.nombres COLLATE NOCASE, u.apellidos COLLATE NOCASE
      `).all<CandidatePsychologistOption>()
    : null;

  const [levels, availabilities, jobs, tags, psychologists] = await Promise.all([
    db.prepare("SELECT id, nombre FROM nivel_academico ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM disponibilidades ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM cargos ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    db.prepare("SELECT id, nombre FROM tags ORDER BY nombre COLLATE NOCASE")
      .all<CandidateCatalogItem>(),
    psychologistsQuery,
  ]);

  return {
    nivelesAcademicos: levels.results,
    disponibilidades: availabilities.results,
    cargos: jobs.results,
    tags: tags.results,
    psicologas: psychologists?.results ?? [],
  };
}

async function catalogIdsExist(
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

export async function createCandidate(
  auth: AuthContext,
  input: CreateCandidateInput,
): Promise<number> {
  const db = await getDatabase();
  const cargoIds = [...new Set(input.cargos)];
  const tagIds = [...new Set(input.tags)];
  const [validLevel, validAvailability, validJobs, validTags] = await Promise.all([
    catalogIdsExist(db, "nivel_academico", [input.nivel_academico_fk]),
    catalogIdsExist(db, "disponibilidades", [input.disponibilidad_fk]),
    catalogIdsExist(db, "cargos", cargoIds),
    catalogIdsExist(db, "tags", tagIds),
  ]);

  if (!validLevel || !validAvailability || !validJobs || !validTags) {
    throw new CandidateReferenceError("Uno o más valores de catálogo ya no son válidos");
  }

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
          WHERE u.id = ? AND r.nombre = 'PSICOLOGA'
          LIMIT 1
        `)
        .bind(ownerId)
        .first<{ id: number }>();

      if (!owner) {
        throw new CandidateReferenceError("La propietaria seleccionada no es una psicóloga válida");
      }
    }
  }

  const statements = [
    db.prepare(`
      INSERT INTO candidatos (
        nombres,
        apellidos,
        fecha_nacimiento,
        telefono,
        email,
        nivel_academico_fk,
        disponibilidad_fk,
        referido_por,
        observacion_cand,
        notas,
        creado_por_usuario_fk,
        propietario_psicologa_fk
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      input.nombres,
      input.apellidos,
      input.fecha_nacimiento,
      input.telefono,
      input.email,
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

  const results = await db.batch(statements);
  const candidateId = results[0]?.meta.last_row_id;
  if (!candidateId) {
    throw new Error("No se pudo recuperar el ID del candidato creado");
  }

  return candidateId;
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
          c.email,
          d.nombre AS disponibilidad,
          c.referido_por,
          COALESCE(GROUP_CONCAT(DISTINCT ca.nombre), '') AS cargos,
          CASE
            WHEN c.cv_object_key IS NOT NULL AND c.cv_object_key != '' THEN 1
            ELSE 0
          END AS has_cv
        FROM candidatos c
        LEFT JOIN disponibilidades d ON d.id = c.disponibilidad_fk
        LEFT JOIN candidatos_cargo cc ON cc.candidato_fk = c.id
        LEFT JOIN cargos ca ON ca.id = cc.cargo_fk
        WHERE ${scope.whereSql}
        GROUP BY c.id
        ORDER BY c.created_at DESC, c.id DESC
        ${limitSql}
      `,
    )
    .bind(...params)
    .all<CandidateListItem>();

  return result.results;
}
