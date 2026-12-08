-- Separate the original creator from the psychologist currently responsible.
-- Existing candidates remain unassigned because this column is nullable and no
-- backfill is performed.
ALTER TABLE candidatos
ADD COLUMN propietario_psicologa_fk INTEGER DEFAULT NULL
REFERENCES usuarios(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_candidatos_propietario_psicologa
ON candidatos(propietario_psicologa_fk);
