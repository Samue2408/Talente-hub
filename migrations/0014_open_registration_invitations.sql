-- ============================================================
-- 0014_open_registration_invitations.sql
-- Enlaces abiertos de registro (tipo 'RegistroAbierto'):
-- - Reutilizables mientras esten activos.
-- - Con limite configurable de registros (max_usos / usos).
-- - Se pueden desactivar y reactivar (estado 'inactive').
-- - Vencimiento opcional (sin_vencimiento = 1 usa una fecha
--   centinela en expires_at porque la columna es NOT NULL).
-- - Se registra que aspirantes se registraron con cada enlace
--   en la tabla invitaciones_usos.
--
-- Aditiva: los enlaces existentes conservan su comportamiento
-- de un solo uso (max_usos NULL, usos 0, sin_vencimiento 0).
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE invitaciones
ADD COLUMN max_usos INTEGER
CHECK (max_usos IS NULL OR max_usos > 0);

ALTER TABLE invitaciones
ADD COLUMN usos INTEGER NOT NULL DEFAULT 0
CHECK (usos >= 0);

ALTER TABLE invitaciones
ADD COLUMN sin_vencimiento INTEGER NOT NULL DEFAULT 0
CHECK (sin_vencimiento IN (0, 1));

CREATE TABLE IF NOT EXISTS invitaciones_usos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invitacion_fk INTEGER NOT NULL,
  candidato_fk INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invitacion_fk) REFERENCES invitaciones(id) ON DELETE CASCADE,
  FOREIGN KEY (candidato_fk) REFERENCES candidatos(id) ON DELETE CASCADE,
  UNIQUE (invitacion_fk, candidato_fk)
);

CREATE INDEX IF NOT EXISTS idx_invitaciones_usos_invitacion
ON invitaciones_usos(invitacion_fk);

CREATE INDEX IF NOT EXISTS idx_invitaciones_usos_candidato
ON invitaciones_usos(candidato_fk);
