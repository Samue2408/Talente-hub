import { getDatabase } from "@/lib/db/client";

export const CATALOG_KEYS = [
  "niveles",
  "disponibilidades",
  "cargos",
  "tags",
] as const;

export type CatalogKey = (typeof CATALOG_KEYS)[number];

export type CatalogItem = {
  id: number;
  nombre: string;
  usage: number;
};

export type CatalogData = Record<CatalogKey, CatalogItem[]>;

type CatalogMeta = {
  table: string;
  label: string;
  /** Cuenta los aspirantes que referencian la fila `t` del catálogo. */
  usageSql: string;
};

const CATALOGS: Record<CatalogKey, CatalogMeta> = {
  niveles: {
    table: "nivel_academico",
    label: "nivel académico",
    usageSql: "SELECT COUNT(*) FROM candidatos c WHERE c.nivel_academico_fk = t.id",
  },
  disponibilidades: {
    table: "disponibilidades",
    label: "disponibilidad",
    usageSql: "SELECT COUNT(*) FROM candidatos c WHERE c.disponibilidad_fk = t.id",
  },
  cargos: {
    table: "cargos",
    label: "cargo",
    usageSql:
      "SELECT COUNT(*) FROM candidatos_cargo cc WHERE cc.cargo_fk = t.id",
  },
  tags: {
    table: "tags",
    label: "etiqueta",
    usageSql:
      "SELECT COUNT(*) FROM candidatos_tag ct WHERE ct.tag_fk = t.id",
  },
};

export const CATALOG_LABELS: Record<CatalogKey, string> = {
  niveles: "Niveles académicos",
  disponibilidades: "Disponibilidades",
  cargos: "Cargos",
  tags: "Etiquetas",
};

export class CatalogConflictError extends Error {
  constructor(label: string) {
    super(`Ya existe un registro con ese nombre en ${label}.`);
    this.name = "CatalogConflictError";
  }
}

export class CatalogNotFoundError extends Error {
  constructor() {
    super("El registro ya no existe.");
    this.name = "CatalogNotFoundError";
  }
}

export class CatalogInUseError extends Error {
  readonly usage: number;

  constructor(usage: number) {
    super(
      usage === 1
        ? "No se puede eliminar: está en uso por 1 aspirante."
        : `No se puede eliminar: está en uso por ${usage} aspirantes.`,
    );
    this.name = "CatalogInUseError";
    this.usage = usage;
  }
}

export function isCatalogKey(value: string): value is CatalogKey {
  return (CATALOG_KEYS as readonly string[]).includes(value);
}

function metaFor(key: CatalogKey): CatalogMeta {
  return CATALOGS[key];
}

export async function listCatalogs(): Promise<CatalogData> {
  const db = await getDatabase();
  const entries = await Promise.all(
    CATALOG_KEYS.map(async (key) => {
      const meta = metaFor(key);
      const result = await db
        .prepare(
          `SELECT t.id, t.nombre, (${meta.usageSql}) AS usage
           FROM ${meta.table} t
           ORDER BY t.nombre COLLATE NOCASE`,
        )
        .all<CatalogItem>();
      return [key, result.results] as const;
    }),
  );

  return Object.fromEntries(entries) as CatalogData;
}

async function nameTaken(
  key: CatalogKey,
  nombre: string,
  excludeId?: number,
): Promise<boolean> {
  const db = await getDatabase();
  const meta = metaFor(key);
  const row = await db
    .prepare(
      `SELECT t.id FROM ${meta.table} t
       WHERE lower(t.nombre) = lower(?)
         AND (? IS NULL OR t.id <> ?)
       LIMIT 1`,
    )
    .bind(nombre, excludeId ?? null, excludeId ?? null)
    .first<{ id: number }>();

  return Boolean(row);
}

export async function createCatalogItem(
  key: CatalogKey,
  nombre: string,
): Promise<CatalogItem> {
  const meta = metaFor(key);
  if (await nameTaken(key, nombre)) {
    throw new CatalogConflictError(meta.label);
  }

  const db = await getDatabase();
  try {
    const result = await db
      .prepare(`INSERT INTO ${meta.table} (nombre) VALUES (?)`)
      .bind(nombre)
      .run();
    const id = Number(result.meta.last_row_id);
    if (!id) throw new Error("No se pudo recuperar el ID del catálogo");
    return { id, nombre, usage: 0 };
  } catch (error) {
    if (error instanceof Error && /unique/i.test(error.message)) {
      throw new CatalogConflictError(meta.label);
    }
    throw error;
  }
}

export async function updateCatalogItem(
  key: CatalogKey,
  id: number,
  nombre: string,
): Promise<CatalogItem> {
  const db = await getDatabase();
  const meta = metaFor(key);

  const current = await db
    .prepare(`SELECT t.id FROM ${meta.table} t WHERE t.id = ? LIMIT 1`)
    .bind(id)
    .first<{ id: number }>();
  if (!current) throw new CatalogNotFoundError();

  if (await nameTaken(key, nombre, id)) {
    throw new CatalogConflictError(meta.label);
  }

  try {
    await db
      .prepare(`UPDATE ${meta.table} SET nombre = ? WHERE id = ?`)
      .bind(nombre, id)
      .run();
  } catch (error) {
    if (error instanceof Error && /unique/i.test(error.message)) {
      throw new CatalogConflictError(meta.label);
    }
    throw error;
  }

  const usage = await db
    .prepare(`SELECT (${meta.usageSql}) AS usage FROM ${meta.table} t WHERE t.id = ?`)
    .bind(id)
    .first<{ usage: number }>();

  return { id, nombre, usage: usage?.usage ?? 0 };
}

export async function deleteCatalogItem(
  key: CatalogKey,
  id: number,
): Promise<void> {
  const db = await getDatabase();
  const meta = metaFor(key);

  const usage = await db
    .prepare(`SELECT (${meta.usageSql}) AS usage FROM ${meta.table} t WHERE t.id = ?`)
    .bind(id)
    .first<{ usage: number }>();

  if (!usage) throw new CatalogNotFoundError();
  if (usage.usage > 0) throw new CatalogInUseError(usage.usage);

  const result = await db
    .prepare(`DELETE FROM ${meta.table} WHERE id = ?`)
    .bind(id)
    .run();

  if ((result.meta.changes ?? 0) !== 1) {
    throw new CatalogNotFoundError();
  }
}
