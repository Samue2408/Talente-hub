-- HABILITAR CLAVES FORÁNEAS (OBLIGATORIO EN SQLITE)
PRAGMA foreign_keys = ON;

-- TABLA: NIVEL ACADÉMICO
CREATE TABLE IF NOT EXISTS nivel_academico (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    UNIQUE(nombre)
);

-- TABLA: DISPONIBILIDADES
CREATE TABLE IF NOT EXISTS disponibilidades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    UNIQUE(nombre)
);

-- TABLA: CARGOS
CREATE TABLE IF NOT EXISTS cargos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    UNIQUE(nombre)
);

-- TABLA: TAGS
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    UNIQUE(nombre)
);

-- TABLA: CANDIDATOS
CREATE TABLE IF NOT EXISTS candidatos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    fecha_nacimiento TEXT NOT NULL, -- Formato: YYYY-MM-DD
    telefono TEXT NOT NULL,
    email TEXT NOT NULL,
    nivel_academico_fk INTEGER NOT NULL,
    disponibilidad_fk INTEGER NOT NULL,
    referido_por TEXT,
    observacion_cand TEXT,
    notas TEXT,
    cv_object_key TEXT, -- key para link de cv
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (nivel_academico_fk) REFERENCES nivel_academico(id),
    FOREIGN KEY (disponibilidad_fk) REFERENCES disponibilidades(id)
);

-- TABLA: CANDIDATOS_CARGO (Relación Many-to-Many)
CREATE TABLE IF NOT EXISTS candidatos_cargo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidato_fk INTEGER NOT NULL,
    cargo_fk INTEGER NOT NULL,
    FOREIGN KEY (candidato_fk) REFERENCES candidatos(id),
    FOREIGN KEY (cargo_fk) REFERENCES cargos(id),
    UNIQUE(candidato_fk, cargo_fk)
);

-- TABLA: INVITACIONES
CREATE TABLE IF NOT EXISTS invitaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidato_fk INTEGER,
    token_hash TEXT NOT NULL UNIQUE,
    estado TEXT NOT NULL DEFAULT 'active', 
    tipo TEXT NOT NULL, -- Invitacion o Actualizacion
    expires_at TEXT NOT NULL,
    used_at TEXT,
    FOREIGN KEY (candidato_fk) REFERENCES candidatos(id)
);

-- TABLA: CANDIDATOS_TAG (Relación Many-to-Many)
CREATE TABLE IF NOT EXISTS candidatos_tag (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tag_fk INTEGER NOT NULL,
    candidato_fk INTEGER NOT NULL,
    FOREIGN KEY (tag_fk) REFERENCES tags(id),
    FOREIGN KEY (candidato_fk) REFERENCES candidatos(id),
    UNIQUE(candidato_fk, tag_fk)
);

-- OPCIONAL: Índices para mejorar rendimiento en búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_candidatos_nivel ON candidatos(nivel_academico_fk);
CREATE INDEX IF NOT EXISTS idx_candidatos_disponibilidad ON candidatos(disponibilidad_fk);

CREATE INDEX IF NOT EXISTS idx_candidatos_cargo_candidato ON candidatos_cargo(candidato_fk);
CREATE INDEX IF NOT EXISTS idx_candidatos_cargo_cargo ON candidatos_cargo(cargo_fk);

CREATE INDEX IF NOT EXISTS idx_candidatos_tag_candidato ON candidatos_tag(candidato_fk);
CREATE INDEX IF NOT EXISTS idx_candidatos_tag_tag ON candidatos_tag(tag_fk);
