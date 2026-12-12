PRAGMA foreign_keys = ON;

ALTER TABLE usuarios
ADD COLUMN password_reset_required INTEGER NOT NULL DEFAULT 0
CHECK (password_reset_required IN (0, 1));

CREATE TABLE tickets_soporte (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    creado_por_usuario_fk INTEGER NOT NULL,
    asunto TEXT NOT NULL CHECK (length(trim(asunto)) BETWEEN 1 AND 150),
    estado TEXT NOT NULL DEFAULT 'nuevo'
        CHECK (estado IN ('nuevo', 'en_proceso', 'esperando_psicologa', 'resuelto')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creado_por_usuario_fk) REFERENCES usuarios(id)
);

CREATE INDEX idx_tickets_soporte_creador_estado
ON tickets_soporte(creado_por_usuario_fk, estado);

CREATE INDEX idx_tickets_soporte_actualizacion
ON tickets_soporte(updated_at DESC);

CREATE TABLE mensajes_soporte (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_fk INTEGER NOT NULL,
    autor_usuario_fk INTEGER NOT NULL,
    contenido TEXT NOT NULL CHECK (length(trim(contenido)) BETWEEN 1 AND 5000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_fk) REFERENCES tickets_soporte(id),
    FOREIGN KEY (autor_usuario_fk) REFERENCES usuarios(id)
);

CREATE INDEX idx_mensajes_soporte_ticket
ON mensajes_soporte(ticket_fk, created_at, id);

CREATE TABLE historial_soporte (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_fk INTEGER NOT NULL,
    actor_usuario_fk INTEGER NOT NULL,
    mensaje_fk INTEGER,
    tipo TEXT NOT NULL CHECK (tipo IN ('creacion', 'mensaje', 'estado')),
    estado_anterior TEXT
        CHECK (estado_anterior IS NULL OR estado_anterior IN ('nuevo', 'en_proceso', 'esperando_psicologa', 'resuelto')),
    estado_nuevo TEXT NOT NULL
        CHECK (estado_nuevo IN ('nuevo', 'en_proceso', 'esperando_psicologa', 'resuelto')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_fk) REFERENCES tickets_soporte(id),
    FOREIGN KEY (actor_usuario_fk) REFERENCES usuarios(id),
    FOREIGN KEY (mensaje_fk) REFERENCES mensajes_soporte(id)
);

CREATE INDEX idx_historial_soporte_ticket
ON historial_soporte(ticket_fk, created_at, id);

CREATE TABLE notificaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destinatario_usuario_fk INTEGER NOT NULL,
    ticket_fk INTEGER NOT NULL,
    actor_usuario_fk INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('ticket_nuevo', 'ticket_respuesta', 'ticket_estado')),
    leida_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (destinatario_usuario_fk) REFERENCES usuarios(id),
    FOREIGN KEY (ticket_fk) REFERENCES tickets_soporte(id),
    FOREIGN KEY (actor_usuario_fk) REFERENCES usuarios(id)
);

CREATE INDEX idx_notificaciones_usuario_no_leidas
ON notificaciones(destinatario_usuario_fk, leida_at, created_at DESC);
