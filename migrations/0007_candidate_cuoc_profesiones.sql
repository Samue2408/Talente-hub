-- ============================================================
-- 0007_candidate_cuoc_profesiones.sql
-- Vincula aspirantes con profesiones CUOC 2026 (código y nombre oficiales).
-- Aditiva: no modifica columnas existentes ni catálogos de cargos.
-- Un aspirante puede tener varias profesiones.
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS candidatos_cuoc (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidato_fk INTEGER NOT NULL,
    codigo TEXT NOT NULL,
    nombre TEXT NOT NULL,
    denominacion TEXT,
    FOREIGN KEY (candidato_fk) REFERENCES candidatos(id) ON DELETE CASCADE,
    UNIQUE(candidato_fk, codigo)
);

CREATE INDEX IF NOT EXISTS idx_candidatos_cuoc_candidato
ON candidatos_cuoc(candidato_fk);

CREATE INDEX IF NOT EXISTS idx_candidatos_cuoc_codigo
ON candidatos_cuoc(codigo);

CREATE INDEX IF NOT EXISTS idx_candidatos_cuoc_nombre
ON candidatos_cuoc(nombre COLLATE NOCASE);
