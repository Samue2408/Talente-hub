PRAGMA foreign_keys = ON;

-- ============================================================
-- ROLES
-- ============================================================

CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Roles iniciales
INSERT OR IGNORE INTO roles (nombre, descripcion)
VALUES
    ('SUPERADMIN', 'Administrador con acceso completo al sistema'),
    ('PSICOLOGA', 'Usuario encargado de gestionar candidatos y procesos de selección');


-- ============================================================
-- USUARIOS
-- ============================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    rol_fk INTEGER NOT NULL,
    activo INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (rol_fk) REFERENCES roles(id)
);

CREATE INDEX IF NOT EXISTS idx_usuarios_rol
ON usuarios(rol_fk);

CREATE INDEX IF NOT EXISTS idx_usuarios_activo
ON usuarios(activo);


-- ============================================================
-- SESIONES
-- ============================================================

CREATE TABLE IF NOT EXISTS sesiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_fk INTEGER NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TEXT,

    FOREIGN KEY (usuario_fk) REFERENCES usuarios(id)
);

CREATE INDEX IF NOT EXISTS idx_sesiones_usuario
ON sesiones(usuario_fk);

CREATE INDEX IF NOT EXISTS idx_sesiones_expires
ON sesiones(expires_at);


-- ============================================================
-- PROPIETARIO / RESPONSABLE DEL CANDIDATO
-- ============================================================

ALTER TABLE candidatos
ADD COLUMN creado_por_usuario_fk INTEGER;

CREATE INDEX IF NOT EXISTS idx_candidatos_usuario
ON candidatos(creado_por_usuario_fk);


-- ============================================================
-- USUARIO QUE CREÓ LA INVITACIÓN
-- ============================================================

ALTER TABLE invitaciones
ADD COLUMN creado_por_usuario_fk INTEGER;

CREATE INDEX IF NOT EXISTS idx_invitaciones_usuario
ON invitaciones(creado_por_usuario_fk);