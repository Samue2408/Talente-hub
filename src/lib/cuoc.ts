import catalog from "@/data/cuoc-2026.json";

export type CuocOccupation = { c: string; n: string };
export type CuocDenomination = { c: string; o: string; n: string };

type CuocCatalog = {
  occupations: CuocOccupation[];
  denominations: CuocDenomination[];
};

const data = catalog as CuocCatalog;

const occupationByCode = new Map(data.occupations.map((o) => [o.c, o]));

export type CuocSelection = {
  codigo: string;
  nombre: string;
  denominacion: string | null;
};

export function getCuocOccupation(code: string): CuocOccupation | undefined {
  return occupationByCode.get(code);
}

export function isValidCuocCode(code: string): boolean {
  return occupationByCode.has(code);
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export type CuocSearchResult = {
  codigo: string;
  nombre: string;
  denominacion: string | null;
};

export function searchCuoc(query: string, limit = 20): CuocSearchResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];

  const results: CuocSearchResult[] = [];
  const seen = new Set<string>();

  for (const occ of data.occupations) {
    if (normalize(occ.n).includes(q)) {
      seen.add(occ.c);
      results.push({ codigo: occ.c, nombre: occ.n, denominacion: null });
      if (results.length >= limit) return results;
    }
  }

  for (const den of data.denominations) {
    if (!normalize(den.n).includes(q)) continue;
    const occ = occupationByCode.get(den.o);
    if (!occ) continue;
    const key = `${occ.c}::${den.n.toLowerCase()}`;
    if (seen.has(key)) continue;
    // If occupation already matched by name, still allow a denomination match when different.
    if (seen.has(occ.c) && results.some((r) => r.codigo === occ.c && r.denominacion === null)) {
      // keep; denomination adds context but avoid noisy duplicate - include it.
    }
    seen.add(key);
    results.push({ codigo: occ.c, nombre: occ.n, denominacion: den.n });
    if (results.length >= limit) return results;
  }

  return results;
}

export function resolveCuocSelections(
  items: Array<{ codigo: string; denominacion?: string | null }>,
): CuocSelection[] {
  const seen = new Set<string>();
  const resolved: CuocSelection[] = [];
  for (const item of items) {
    const code = String(item.codigo ?? "").trim();
    if (!code || seen.has(code)) continue;
    const occ = occupationByCode.get(code);
    if (!occ) continue;
    seen.add(code);
    const denominacion =
      typeof item.denominacion === "string" && item.denominacion.trim()
        ? item.denominacion.trim().slice(0, 160)
        : null;
    resolved.push({ codigo: occ.c, nombre: occ.n, denominacion });
  }
  return resolved;
}
