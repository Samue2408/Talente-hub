-- ============================================================
-- 0006_candidate_email_unique.sql
-- Regla de negocio (PROJECT_CONTEXT §4): el correo puede repetirse
-- entre psicólogas distintas, pero debe ser único dentro de los
-- candidatos de una misma psicóloga.
--
-- Se usa un índice único sobre lower(email) + propietario_psicologa_fk.
-- SQLite considera NULL distinto de NULL, por lo que los candidatos
-- sin asignar pueden compartir correo entre sí, tal como establece
-- la regla de propiedad.
-- ============================================================

CREATE UNIQUE INDEX IF NOT EXISTS ux_candidatos_email_propietario
ON candidatos(lower(email), propietario_psicologa_fk);
