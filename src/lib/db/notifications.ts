import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { AuthContext } from "@/lib/auth/auth";

export type NotificationType =
  | "ticket_nuevo"
  | "ticket_respuesta"
  | "ticket_estado"
  | "invitacion_completada"
  | "invitacion_vencida"
  | "aviso_admin";

export interface AppNotification {
  id: number;
  tipo: NotificationType;
  titulo: string;
  mensaje: string;
  enlace: string | null;
  leida_at: string | null;
  created_at: string;
}

export class InvalidNotificationRecipientsError extends Error {
  constructor() {
    super("Selecciona únicamente psicólogas activas");
    this.name = "InvalidNotificationRecipientsError";
  }
}

async function database() {
  const { env } = await getCloudflareContext();
  return (env as CloudflareEnv).DB;
}

export async function createAdminNotification(
  auth: AuthContext,
  input: {
    recipientIds: number[];
    title: string;
    message: string;
    href: string | null;
  },
): Promise<number> {
  if (auth.user.role !== "SUPERADMIN") {
    throw new Error("Solo SUPERADMIN puede enviar avisos");
  }

  const recipientIds = [...new Set(input.recipientIds)];
  if (recipientIds.length === 0) throw new InvalidNotificationRecipientsError();

  const db = await database();
  const result = await db
    .prepare(`
      WITH requested_ids AS (
        SELECT DISTINCT CAST(value AS INTEGER) AS id
        FROM json_each(?)
      ),
      active_psychologists AS (
        SELECT u.id
        FROM requested_ids requested
        INNER JOIN usuarios u ON u.id = requested.id AND u.activo = 1
        INNER JOIN roles r ON r.id = u.rol_fk AND r.nombre = 'PSICOLOGA'
      )
      INSERT INTO notificaciones (
        destinatario_usuario_fk,
        actor_usuario_fk,
        tipo,
        titulo,
        mensaje,
        enlace
      )
      SELECT id, ?, 'aviso_admin', ?, ?, ?
      FROM active_psychologists
      WHERE (SELECT COUNT(*) FROM active_psychologists) =
        (SELECT COUNT(*) FROM requested_ids)
    `)
    .bind(
      JSON.stringify(recipientIds),
      auth.user.id,
      input.title,
      input.message,
      input.href,
    )
    .run();

  const sentCount = Number(result.meta.changes ?? 0);
  if (sentCount !== recipientIds.length) {
    throw new InvalidNotificationRecipientsError();
  }
  return sentCount;
}

export async function getUnreadNotificationCount(userId: number): Promise<number> {
  const db = await database();
  const result = await db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM notificaciones
      WHERE destinatario_usuario_fk = ? AND leida_at IS NULL
    `)
    .bind(userId)
    .first<{ count: number }>();

  return Number(result?.count ?? 0);
}

export async function listNotifications(userId: number): Promise<{
  notifications: AppNotification[];
  unreadCount: number;
}> {
  const db = await database();
  const [notifications, unreadCount] = await Promise.all([
    db.prepare(`
      SELECT
        id,
        tipo,
        titulo,
        mensaje,
        enlace,
        leida_at,
        created_at
      FROM notificaciones
      WHERE destinatario_usuario_fk = ?
      ORDER BY created_at DESC, id DESC
      LIMIT 100
    `).bind(userId).all<AppNotification>(),
    getUnreadNotificationCount(userId),
  ]);

  return {
    notifications: notifications.results,
    unreadCount,
  };
}

export async function markNotificationRead(
  notificationId: number,
  userId: number,
): Promise<boolean> {
  const db = await database();
  const result = await db
    .prepare(`
      UPDATE notificaciones
      SET leida_at = CURRENT_TIMESTAMP
      WHERE id = ? AND destinatario_usuario_fk = ? AND leida_at IS NULL
    `)
    .bind(notificationId, userId)
    .run();

  if ((result.meta.changes ?? 0) > 0) return true;

  const existing = await db
    .prepare("SELECT 1 FROM notificaciones WHERE id = ? AND destinatario_usuario_fk = ?")
    .bind(notificationId, userId)
    .first<{ 1: number }>();
  return existing !== null;
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  const db = await database();
  await db
    .prepare(`
      UPDATE notificaciones
      SET leida_at = CURRENT_TIMESTAMP
      WHERE destinatario_usuario_fk = ? AND leida_at IS NULL
    `)
    .bind(userId)
    .run();
}
