import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { AuthContext } from "@/lib/auth/auth";

export type SupportTicketStatus =
  | "nuevo"
  | "en_proceso"
  | "esperando_psicologa"
  | "resuelto";

export type SupportHistoryType = "creacion" | "mensaje" | "estado";

export interface SupportTicketListItem {
  id: number;
  asunto: string;
  estado: SupportTicketStatus;
  created_at: string;
  updated_at: string;
  creador_usuario_fk: number;
  creador_nombre: string;
  ultimo_mensaje: string | null;
}

export type SupportTicketRecord = SupportTicketListItem;

export interface SupportHistoryEntry {
  id: number;
  actor_usuario_fk: number;
  actor_nombre: string;
  actor_rol: string;
  mensaje: string | null;
  tipo: SupportHistoryType;
  estado_anterior: SupportTicketStatus | null;
  estado_nuevo: SupportTicketStatus;
  created_at: string;
}

export interface SupportTicketDetail {
  ticket: SupportTicketRecord;
  history: SupportHistoryEntry[];
}

async function database() {
  const { env } = await getCloudflareContext();
  return (env as CloudflareEnv).DB;
}

export async function listSupportTickets(
  auth: AuthContext,
): Promise<SupportTicketListItem[]> {
  const db = await database();
  const psychologistScope =
    auth.user.role === "PSICOLOGA" ? "WHERE t.creado_por_usuario_fk = ?" : "";
  const statement = db.prepare(`
    SELECT
      t.id,
      t.asunto,
      t.estado,
      t.created_at,
      t.updated_at,
      t.creado_por_usuario_fk AS creador_usuario_fk,
      u.nombres || ' ' || u.apellidos AS creador_nombre,
      (
        SELECT m.contenido
        FROM mensajes_soporte m
        WHERE m.ticket_fk = t.id
        ORDER BY m.id DESC
        LIMIT 1
      ) AS ultimo_mensaje
    FROM tickets_soporte t
    INNER JOIN usuarios u ON u.id = t.creado_por_usuario_fk
    ${psychologistScope}
    ORDER BY t.updated_at DESC, t.id DESC
    LIMIT 200
  `);

  const result =
    auth.user.role === "PSICOLOGA"
      ? await statement.bind(auth.user.id).all<SupportTicketListItem>()
      : await statement.all<SupportTicketListItem>();

  return result.results;
}

async function getTicketRecord(
  auth: AuthContext,
  ticketId: number,
): Promise<SupportTicketRecord | null> {
  const db = await database();
  const psychologistScope =
    auth.user.role === "PSICOLOGA" ? "AND t.creado_por_usuario_fk = ?" : "";
  const statement = db.prepare(`
    SELECT
      t.id,
      t.asunto,
      t.estado,
      t.created_at,
      t.updated_at,
      t.creado_por_usuario_fk AS creador_usuario_fk,
      u.nombres || ' ' || u.apellidos AS creador_nombre,
      (
        SELECT m.contenido
        FROM mensajes_soporte m
        WHERE m.ticket_fk = t.id
        ORDER BY m.id DESC
        LIMIT 1
      ) AS ultimo_mensaje
    FROM tickets_soporte t
    INNER JOIN usuarios u ON u.id = t.creado_por_usuario_fk
    WHERE t.id = ?
    ${psychologistScope}
    LIMIT 1
  `);
  const query =
    auth.user.role === "PSICOLOGA"
      ? statement.bind(ticketId, auth.user.id)
      : statement.bind(ticketId);

  return query.first<SupportTicketRecord>();
}

export async function getSupportTicket(
  auth: AuthContext,
  ticketId: number,
): Promise<SupportTicketDetail | null> {
  const [ticket, db] = await Promise.all([
    getTicketRecord(auth, ticketId),
    database(),
  ]);
  if (!ticket) return null;

  const history = await db
    .prepare(
      `
      SELECT
        h.id,
        h.actor_usuario_fk,
        u.nombres || ' ' || u.apellidos AS actor_nombre,
        r.nombre AS actor_rol,
        m.contenido AS mensaje,
        h.tipo,
        h.estado_anterior,
        h.estado_nuevo,
        h.created_at
      FROM historial_soporte h
      INNER JOIN usuarios u ON u.id = h.actor_usuario_fk
      INNER JOIN roles r ON r.id = u.rol_fk
      LEFT JOIN mensajes_soporte m ON m.id = h.mensaje_fk
      WHERE h.ticket_fk = ?
      ORDER BY h.created_at, h.id
      LIMIT 500
    `,
    )
    .bind(ticketId)
    .all<SupportHistoryEntry>();

  return { ticket, history: history.results };
}

export async function createSupportTicket(
  userId: number,
  subject: string,
  message: string,
): Promise<number> {
  const db = await database();
  const results = await db.batch([
    db
      .prepare("INSERT INTO tickets_soporte (creado_por_usuario_fk, asunto) VALUES (?, ?)")
      .bind(userId, subject),
    db
      .prepare(
        "INSERT INTO mensajes_soporte (ticket_fk, autor_usuario_fk, contenido) VALUES (last_insert_rowid(), ?, ?)",
      )
      .bind(userId, message),
    db.prepare(`
      INSERT INTO historial_soporte (
        ticket_fk, actor_usuario_fk, mensaje_fk, tipo, estado_anterior, estado_nuevo
      )
      SELECT m.ticket_fk, ?, m.id, 'creacion', NULL, 'nuevo'
      FROM mensajes_soporte m
      WHERE m.id = last_insert_rowid()
    `).bind(userId),
    db.prepare(`
      INSERT INTO notificaciones (
        destinatario_usuario_fk, ticket_fk, actor_usuario_fk, tipo, titulo, mensaje, enlace
      )
      SELECT
        u.id,
        h.ticket_fk,
        actor.id,
        'ticket_nuevo',
        'Nuevo ticket de soporte',
        actor.nombres || ' ' || actor.apellidos || ': ' || t.asunto,
        '/soporte/' || h.ticket_fk
      FROM historial_soporte h
      INNER JOIN tickets_soporte t ON t.id = h.ticket_fk
      INNER JOIN usuarios actor ON actor.id = h.actor_usuario_fk
      CROSS JOIN usuarios u
      INNER JOIN roles r ON r.id = u.rol_fk
      WHERE h.id = last_insert_rowid()
        AND changes() = 1
        AND r.nombre = 'SUPERADMIN'
        AND u.activo = 1
    `),
  ]);

  const ticketId = results[0].meta.last_row_id;
  if (typeof ticketId !== "number" || ticketId <= 0) {
    throw new Error("No se pudo crear el ticket de soporte");
  }
  return ticketId;
}

export type AddSupportMessageResult =
  | { ok: true; status: SupportTicketStatus }
  | { ok: false; reason: "not_found" | "reply_not_allowed" | "resolved" | "conflict" };

export async function addSupportMessage(
  auth: AuthContext,
  ticketId: number,
  content: string,
): Promise<AddSupportMessageResult> {
  const ticket = await getTicketRecord(auth, ticketId);
  if (!ticket) return { ok: false, reason: "not_found" };

  if (ticket.estado === "resuelto") {
    return { ok: false, reason: "resolved" };
  }

  let nextStatus: SupportTicketStatus;
  if (auth.user.role === "PSICOLOGA") {
    if (ticket.estado !== "esperando_psicologa") {
      return { ok: false, reason: "reply_not_allowed" };
    }
    nextStatus = "en_proceso";
  } else {
    nextStatus = "esperando_psicologa";
  }

  const db = await database();
  const updateScope =
    auth.user.role === "PSICOLOGA" ? "AND creado_por_usuario_fk = ?" : "";
  const updateBindings =
    auth.user.role === "PSICOLOGA"
      ? [nextStatus, ticketId, ticket.estado, auth.user.id]
      : [nextStatus, ticketId, ticket.estado];

  const statements = [
    db
      .prepare(`
        UPDATE tickets_soporte
        SET estado = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND estado = ? ${updateScope}
      `)
      .bind(...updateBindings),
    db
      .prepare(`
        INSERT INTO mensajes_soporte (ticket_fk, autor_usuario_fk, contenido)
        SELECT ?, ?, ? WHERE changes() = 1
      `)
      .bind(ticketId, auth.user.id, content),
    db
      .prepare(`
        INSERT INTO historial_soporte (
          ticket_fk, actor_usuario_fk, mensaje_fk, tipo, estado_anterior, estado_nuevo
        )
        SELECT ?, ?, last_insert_rowid(), 'mensaje', ?, ?
        WHERE changes() = 1
      `)
      .bind(ticketId, auth.user.id, ticket.estado, nextStatus),
  ];

  if (auth.user.role === "PSICOLOGA") {
    statements.push(
      db.prepare(`
        INSERT INTO notificaciones (
          destinatario_usuario_fk, ticket_fk, actor_usuario_fk, tipo, titulo, mensaje, enlace
        )
        SELECT
          u.id,
          t.id,
          actor.id,
          'ticket_respuesta',
          'Nueva respuesta en un ticket',
          actor.nombres || ' ' || actor.apellidos || ': ' || t.asunto,
          '/soporte/' || t.id
        FROM tickets_soporte t
        INNER JOIN usuarios actor ON actor.id = ?
        CROSS JOIN usuarios u
        INNER JOIN roles r ON r.id = u.rol_fk
        WHERE t.id = ? AND changes() = 1
          AND r.nombre = 'SUPERADMIN'
          AND u.activo = 1
      `).bind(auth.user.id, ticketId),
    );
  } else {
    statements.push(
      db.prepare(`
        INSERT INTO notificaciones (
          destinatario_usuario_fk, ticket_fk, actor_usuario_fk, tipo, titulo, mensaje, enlace
        )
        SELECT
          t.creado_por_usuario_fk,
          t.id,
          actor.id,
          'ticket_respuesta',
          'Nueva respuesta en un ticket',
          actor.nombres || ' ' || actor.apellidos || ': ' || t.asunto,
          '/soporte/' || t.id
        FROM tickets_soporte t
        INNER JOIN usuarios actor ON actor.id = ?
        WHERE t.id = ? AND changes() = 1
      `).bind(auth.user.id, ticketId),
    );
  }

  const results = await db.batch(statements);
  if ((results[0].meta.changes ?? 0) === 0) {
    return { ok: false, reason: "conflict" };
  }

  return { ok: true, status: nextStatus };
}

export async function setSupportTicketStatus(
  auth: AuthContext,
  ticketId: number,
  nextStatus: "en_proceso" | "resuelto",
): Promise<"updated" | "not_found" | "unchanged" | "conflict"> {
  if (auth.user.role !== "SUPERADMIN") return "not_found";
  const ticket = await getTicketRecord(auth, ticketId);
  if (!ticket) return "not_found";
  if (ticket.estado === nextStatus) return "unchanged";

  const db = await database();
  const results = await db.batch([
    db
      .prepare(`
        UPDATE tickets_soporte
        SET estado = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND estado = ?
      `)
      .bind(nextStatus, ticketId, ticket.estado),
    db.prepare(`
      INSERT INTO historial_soporte (
        ticket_fk, actor_usuario_fk, mensaje_fk, tipo, estado_anterior, estado_nuevo
      )
      SELECT ?, ?, NULL, 'estado', ?, ?
      WHERE changes() = 1
    `).bind(ticketId, auth.user.id, ticket.estado, nextStatus),
    db.prepare(`
      INSERT INTO notificaciones (
        destinatario_usuario_fk, ticket_fk, actor_usuario_fk, tipo, titulo, mensaje, enlace
      )
      SELECT
        t.creado_por_usuario_fk,
        t.id,
        actor.id,
        'ticket_estado',
        'Actualización del estado de un ticket',
        actor.nombres || ' ' || actor.apellidos || ' actualizó el ticket "'
          || t.asunto || '" a ' || t.estado || '.',
        '/soporte/' || t.id
      FROM tickets_soporte t
      INNER JOIN usuarios actor ON actor.id = ?
      WHERE t.id = ? AND changes() = 1
    `).bind(auth.user.id, ticketId),
  ]);

  return (results[0].meta.changes ?? 0) > 0 ? "updated" : "conflict";
}
