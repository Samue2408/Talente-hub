import { getCloudflareContext } from "@opennextjs/cloudflare";

export type NotificationType =
  | "ticket_nuevo"
  | "ticket_respuesta"
  | "ticket_estado";

export interface AppNotification {
  id: number;
  tipo: NotificationType;
  leida_at: string | null;
  created_at: string;
  ticket_fk: number;
  asunto: string;
  actor_nombre: string;
}

async function database() {
  const { env } = await getCloudflareContext();
  return (env as CloudflareEnv).DB;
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
        n.id,
        n.tipo,
        n.leida_at,
        n.created_at,
        n.ticket_fk,
        t.asunto,
        u.nombres || ' ' || u.apellidos AS actor_nombre
      FROM notificaciones n
      INNER JOIN tickets_soporte t ON t.id = n.ticket_fk
      INNER JOIN usuarios u ON u.id = n.actor_usuario_fk
      WHERE n.destinatario_usuario_fk = ?
      ORDER BY n.created_at DESC, n.id DESC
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
