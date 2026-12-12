"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import type { AppNotification } from "@/lib/db/notifications";
import { NOTIFICATIONS_UPDATED_EVENT } from "@/lib/notification-events";

type NotificationResponse = {
  notifications?: AppNotification[];
  unreadCount?: number;
  error?: string;
};

const notificationTitles: Record<AppNotification["tipo"], string> = {
  ticket_nuevo: "Nuevo ticket de soporte",
  ticket_respuesta: "Nueva respuesta en un ticket",
  ticket_estado: "Actualización del estado de un ticket",
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = (await response.json()) as NotificationResponse;
      if (!response.ok) throw new Error(data.error ?? "No se pudieron cargar las notificaciones");
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function markRead(id: number) {
    setUpdating(true);
    setError("");
    try {
      const response = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar la notificación");
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
      await loadNotifications();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Error inesperado");
    } finally {
      setUpdating(false);
    }
  }

  async function markAllRead() {
    setUpdating(true);
    setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudieron actualizar las notificaciones");
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
      await loadNotifications();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Error inesperado");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Notificaciones"
        description={`${unreadCount} sin leer`}
        actions={
          <ButtonsHub
            variant="secondary"
            onClick={() => void markAllRead()}
            disabled={updating || unreadCount === 0}
          >
            Marcar todas como leídas
          </ButtonsHub>
        }
      />
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      <SurfaceCard
        title="Actividad reciente"
        action={
          <ButtonsHub
            variant="secondary"
            icon="refresh-cw"
            onClick={() => void loadNotifications()}
            disabled={loading}
            ariaLabel="Actualizar notificaciones"
          />
        }
      >
        {loading ? (
          <p className="text-sm text-(--muted)">Cargando notificaciones…</p>
        ) : notifications.length === 0 ? (
          <p className="text-sm text-(--muted)">No tienes notificaciones.</p>
        ) : (
          <ul className="space-y-3">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`rounded-[var(--control-radius)] border p-4 ${
                  notification.leida_at
                    ? "border-(--border) bg-(--surface)"
                    : "border-(--color-tertiary) bg-(--brand-soft)"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-(--color-primary)">
                      {notificationTitles[notification.tipo]}
                    </h2>
                    <p className="mt-1 text-sm text-(--foreground)">
                      {notification.actor_nombre} · {notification.asunto}
                    </p>
                    <time className="mt-2 block text-xs text-(--muted)" dateTime={notification.created_at}>
                      {formatDate(notification.created_at)}
                    </time>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/soporte/${notification.ticket_fk}`}
                      className="rounded px-2 py-1 text-sm font-medium text-(--color-tertiary) hover:underline"
                    >
                      Ver ticket
                    </Link>
                    {!notification.leida_at && (
                      <ButtonsHub
                        variant="ghost"
                        disabled={updating}
                        onClick={() => void markRead(notification.id)}
                      >
                        Marcar leída
                      </ButtonsHub>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>
    </PageContainer>
  );
}
