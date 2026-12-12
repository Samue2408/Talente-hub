PRAGMA foreign_keys = ON;

ALTER TABLE candidatos
ADD COLUMN genero TEXT
CHECK (
  genero IS NULL OR genero IN (
    'Mujer',
    'Hombre',
    'No binario',
    'Otro',
    'Prefiero no responder'
  )
);

ALTER TABLE candidatos
ADD COLUMN profesion_manual TEXT
CHECK (
  profesion_manual IS NULL OR
  length(trim(profesion_manual)) BETWEEN 1 AND 160
);
