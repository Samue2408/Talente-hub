-- ============================================================
-- 0005_catalog_seed.sql
-- Datos iniciales de los catálogos de candidatos.
--
-- Solo inserta filas en tablas existentes (nivel_academico,
-- disponibilidades, cargos, tags). No crea ni altera columnas,
-- claves foráneas ni índices.
--
-- Es idempotente: usa INSERT OR IGNORE para respetar el
-- UNIQUE(nombre) de cada tabla y no pisar filas que ya hayan
-- sido cargadas manualmente.
--
-- Fuentes:
--   - disponibilidades y tags: especificación original del proyecto
--     (PROJECT_CONTEXT.md en HEAD, secciones "Disponibilidad" y "Etiquetas").
--   - cargos: las categorías generales de la misma especificación
--     (sección "Categorías"). El esquema no tiene tabla `categorias`.
--   - nivel_academico: escalera educativa mínima, pendiente de
--     validación por parte de la psicología responsable.
-- ============================================================

PRAGMA foreign_keys = ON;

-- NIVEL ACADÉMICO
INSERT OR IGNORE INTO nivel_academico (nombre) VALUES
    ('Bachillerato'),
    ('Técnico Superior'),
    ('Tecnólogo'),
    ('Licenciatura'),
    ('Maestría');

-- DISPONIBILIDADES
INSERT OR IGNORE INTO disponibilidades (nombre) VALUES
    ('Disponible inmediatamente'),
    ('Disponible próximamente'),
    ('No disponible');

-- CARGOS
INSERT OR IGNORE INTO cargos (nombre) VALUES
    ('Administrativo'),
    ('Comercial'),
    ('Tecnología'),
    ('Salud'),
    ('Logística'),
    ('Operativo'),
    ('Financiero'),
    ('Recursos Humanos');

-- TAGS
INSERT OR IGNORE INTO tags (nombre) VALUES
    ('Bilingüe'),
    ('Excelente actitud'),
    ('Disponibilidad inmediata'),
    ('Con vehículo'),
    ('Muy recomendado'),
    ('Referido de confianza');
