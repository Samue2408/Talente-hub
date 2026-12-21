-- ============================================================
-- 0013_candidate_identity_location.sql
-- Datos de identidad y ubicación del aspirante:
-- tipo y número de documento, departamento y ciudad de residencia.
--
-- Los catálogos viven en JSON (src/data/document-types.json y
-- src/data/colombia.json); en la base solo se guardan los códigos.
-- Las columnas quedan nullable para no romper aspirantes existentes;
-- la validación de obligatoriedad y formato se aplica en la app.
--
-- El documento es único dentro de los aspirantes de una misma
-- psicóloga (misma regla que el correo en 0006). SQLite considera
-- NULL distinto de NULL, por lo que los candidatos sin asignar
-- pueden repetir documento entre sí.
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE candidatos
ADD COLUMN tipo_documento TEXT
CHECK (
  tipo_documento IS NULL OR tipo_documento IN ('CC', 'TI', 'CE', 'PPT')
);

ALTER TABLE candidatos
ADD COLUMN numero_documento TEXT
CHECK (
  numero_documento IS NULL OR
  length(trim(numero_documento)) BETWEEN 6 AND 20
);

ALTER TABLE candidatos
ADD COLUMN departamento_codigo TEXT
CHECK (
  departamento_codigo IS NULL OR length(departamento_codigo) = 2
);

ALTER TABLE candidatos
ADD COLUMN ciudad_codigo TEXT
CHECK (
  ciudad_codigo IS NULL OR length(ciudad_codigo) = 5
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_candidatos_documento_propietario
ON candidatos(tipo_documento, numero_documento, propietario_psicologa_fk)
WHERE tipo_documento IS NOT NULL AND numero_documento IS NOT NULL;
