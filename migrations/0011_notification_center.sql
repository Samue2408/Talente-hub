ALTER TABLE notificaciones RENAME TO notificaciones_legacy;
DROP INDEX IF EXISTS idx_notificaciones_usuario_no_leidas;

CREATE TABLE notificaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destinatario_usuario_fk INTEGER NOT NULL,
    ticket_fk INTEGER,
    invitacion_fk INTEGER,
    actor_usuario_fk INTEGER,
    tipo TEXT NOT NULL CHECK (
        tipo IN (
            'ticket_nuevo',
            'ticket_respuesta',
            'ticket_estado',
            'invitacion_completada',
            'invitacion_vencida',
            'aviso_admin'
        )
    ),
    titulo TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 120),
    mensaje TEXT NOT NULL CHECK (length(trim(mensaje)) BETWEEN 1 AND 4000),
    enlace TEXT CHECK (
        enlace IS NULL OR (
            substr(enlace, 1, 1) = '/' AND
            substr(enlace, 1, 2) <> '//' AND
            instr(enlace, char(92)) = 0
        )
    ),
    event_key TEXT UNIQUE,
    leida_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (destinatario_usuario_fk) REFERENCES usuarios(id),
    FOREIGN KEY (ticket_fk) REFERENCES tickets_soporte(id),
    FOREIGN KEY (invitacion_fk) REFERENCES invitaciones(id),
    FOREIGN KEY (actor_usuario_fk) REFERENCES usuarios(id)
);

INSERT INTO notificaciones (
    id,
    destinatario_usuario_fk,
    ticket_fk,
    actor_usuario_fk,
    tipo,
    titulo,
    mensaje,
    enlace,
    leida_at,
    created_at
)
SELECT
    n.id,
    n.destinatario_usuario_fk,
    n.ticket_fk,
    n.actor_usuario_fk,
    n.tipo,
    CASE n.tipo
        WHEN 'ticket_nuevo' THEN 'Nuevo ticket de soporte'
        WHEN 'ticket_respuesta' THEN 'Nueva respuesta en un ticket'
        ELSE 'Actualización del estado de un ticket'
    END,
    COALESCE(NULLIF(TRIM(u.nombres || ' ' || u.apellidos), ''), 'Equipo de soporte')
        || ' · ' || t.asunto,
    '/soporte/' || n.ticket_fk,
    n.leida_at,
    n.created_at
FROM notificaciones_legacy n
INNER JOIN tickets_soporte t ON t.id = n.ticket_fk
LEFT JOIN usuarios u ON u.id = n.actor_usuario_fk;

DROP TABLE notificaciones_legacy;

CREATE INDEX idx_notificaciones_usuario_no_leidas
ON notificaciones(destinatario_usuario_fk, leida_at, created_at DESC);

CREATE INDEX idx_notificaciones_invitacion
ON notificaciones(invitacion_fk, tipo);
