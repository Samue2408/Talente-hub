-- ============================================================
-- 0008_invitation_ownership.sql
-- Soporta invitaciones de registro (nuevo aspirante) guardando
-- a qué psicóloga quedará asociado el aspirante.
-- Aditiva: no modifica datos existentes.
-- Nota: creado_por_usuario_fk ya existía en invitaciones.
-- ============================================================

PRAGMA foreign_keys = ON;

ALTER TABLE invitaciones ADD COLUMN propietario_psicologa_fk INTEGER REFERENCES usuarios(id);

CREATE INDEX IF NOT EXISTS idx_invitaciones_propietario
ON invitaciones(propietario_psicologa_fk);
