export function invitationCompletedNotificationStatement(
  db: D1Database,
  invitationId: number,
  candidateId: number,
): D1PreparedStatement {
  return db
    .prepare(`
      INSERT INTO notificaciones (
        destinatario_usuario_fk,
        invitacion_fk,
        actor_usuario_fk,
        tipo,
        titulo,
        mensaje,
        enlace,
        event_key
      )
      SELECT
        c.propietario_psicologa_fk,
        i.id,
        i.creado_por_usuario_fk,
        'invitacion_completada',
        'Formulario de invitación completado',
        CASE i.tipo
          WHEN 'Actualizacion' THEN
            'Se actualizaron los datos de ' || c.nombres || ' ' || c.apellidos || '.'
          ELSE
            c.nombres || ' ' || c.apellidos || ' completó su formulario de registro.'
        END,
        '/candidatos/' || c.id,
        'invitation-completed:' || i.id
      FROM invitaciones i
      INNER JOIN candidatos c ON c.id = ?
      INNER JOIN usuarios psicologa
        ON psicologa.id = c.propietario_psicologa_fk
       AND psicologa.activo = 1
      INNER JOIN roles r
        ON r.id = psicologa.rol_fk
       AND r.nombre = 'PSICOLOGA'
      WHERE i.id = ?
        AND i.candidato_fk = c.id
        AND i.estado = 'used'
        AND i.used_at IS NOT NULL
      ON CONFLICT(event_key) DO NOTHING
    `)
    .bind(candidateId, invitationId);
}

export function openInvitationCompletedNotificationStatement(
  db: D1Database,
  invitationId: number,
  candidateId: number,
): D1PreparedStatement {
  return db
    .prepare(`
      INSERT INTO notificaciones (
        destinatario_usuario_fk,
        invitacion_fk,
        actor_usuario_fk,
        tipo,
        titulo,
        mensaje,
        enlace,
        event_key
      )
      SELECT
        c.propietario_psicologa_fk,
        i.id,
        i.creado_por_usuario_fk,
        'invitacion_completada',
        'Nuevo registro desde enlace abierto',
        c.nombres || ' ' || c.apellidos || ' completó su formulario de registro.',
        '/candidatos/' || c.id,
        'open-invitation-completed:' || i.id || ':' || c.id
      FROM invitaciones i
      INNER JOIN candidatos c ON c.id = ?
      INNER JOIN usuarios psicologa
        ON psicologa.id = c.propietario_psicologa_fk
       AND psicologa.activo = 1
      INNER JOIN roles r
        ON r.id = psicologa.rol_fk
       AND r.nombre = 'PSICOLOGA'
      WHERE i.id = ?
        AND i.tipo = 'RegistroAbierto'
      ON CONFLICT(event_key) DO NOTHING
    `)
    .bind(candidateId, invitationId);
}

export async function notifyExpiredInvitations(db: D1Database): Promise<number> {
  const result = await db
    .prepare(`
      INSERT INTO notificaciones (
        destinatario_usuario_fk,
        invitacion_fk,
        actor_usuario_fk,
        tipo,
        titulo,
        mensaje,
        enlace,
        event_key
      )
      SELECT
        COALESCE(i.propietario_psicologa_fk, c.propietario_psicologa_fk),
        i.id,
        i.creado_por_usuario_fk,
        'invitacion_vencida',
        'Invitación vencida',
        CASE
          WHEN c.id IS NULL THEN 'Una invitación de registro venció.'
          ELSE 'La invitación para actualizar los datos de '
            || c.nombres || ' ' || c.apellidos || ' venció.'
        END,
        CASE WHEN c.id IS NULL THEN NULL ELSE '/candidatos/' || c.id END,
        'invitation-expired:' || i.id
      FROM invitaciones i
      LEFT JOIN candidatos c ON c.id = i.candidato_fk
      INNER JOIN usuarios psicologa
        ON psicologa.id = COALESCE(i.propietario_psicologa_fk, c.propietario_psicologa_fk)
       AND psicologa.activo = 1
      INNER JOIN roles r
        ON r.id = psicologa.rol_fk
       AND r.nombre = 'PSICOLOGA'
      WHERE i.estado = 'active'
        AND i.used_at IS NULL
        AND (i.max_usos IS NULL OR i.usos < i.max_usos)
        AND datetime(i.expires_at) <= datetime('now')
      ON CONFLICT(event_key) DO NOTHING
    `)
    .run();

  return Number(result.meta.changes ?? 0);
}
