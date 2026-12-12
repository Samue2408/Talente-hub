"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import ButtonsHub from "@/components/buttons-hub";
import CheckboxesHub from "@/components/checkboxes-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TextareasHub from "@/components/textareas-hub";
import type { AppNotification } from "@/lib/db/notifications";
import { NOTIFICATIONS_UPDATED_EVENT } from "@/lib/notification-events";
import type { NotificationRecipient } from "@/lib/users/users.service";

type NotificationResponse = {
  notifications?: AppNotification[];
  unreadCount?: number;
  error?: string;
};

type NotificationCenterProps = {
  isSuperAdmin: boolean;
  recipients: NotificationRecipient[];
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function NotificationCenter({
  isSuperAdmin,
  recipients,
}: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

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

  async function sendAdminNotification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    setNotice("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const selectedRecipients = formData.getAll("recipientIds").map(String);
    const recipientIds = selectedRecipients.includes("all")
      ? recipients.map((recipient) => recipient.id)
      : selectedRecipients.map(Number);

    try {
      if (recipientIds.length === 0) {
        throw new Error("Selecciona al menos una psicóloga activa");
      }

      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientIds,
          title: formData.get("title"),
          message: formData.get("message"),
          href: String(formData.get("href") ?? "").trim() || null,
        }),
      });
      const data = (await response.json()) as {
        sentCount?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo enviar el aviso");
      }

      form.reset();
      setNotice(`Aviso enviado a ${data.sentCount ?? recipientIds.length} psicóloga(s).`);
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Error inesperado");
    } finally {
      setSending(false);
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
      {notice && <FeedbackBanner tone="success">{notice}</FeedbackBanner>}
      {isSuperAdmin && (
        <SurfaceCard title="Enviar aviso a psicólogas">
          <form onSubmit={sendAdminNotification} className="space-y-4">
            <CheckboxesHub
              id="notification-recipients"
              label="Destinatarias"
              name="recipientIds"
              options={[
                { value: "all", label: "Todas las psicólogas activas" },
                ...recipients.map((recipient) => ({
                  value: String(recipient.id),
                  label: `${recipient.nombres} ${recipient.apellidos}`,
                })),
              ]}
              helpText="Puedes seleccionar una o varias personas, o enviar a todo el equipo activo."
            />
            <InputsHub
              id="notification-title"
              label="Título"
              name="title"
              required
              maxLength={120}
              placeholder="Escribe un título breve"
            />
            <TextareasHub
              id="notification-message"
              label="Mensaje"
              name="message"
              required
              maxLength={4000}
              rows={4}
              placeholder="Escribe el aviso para las psicólogas seleccionadas"
            />
            <div>
              <InputsHub
                id="notification-href"
                label="Enlace interno (opcional)"
                name="href"
                placeholder="/candidatos"
              />
              <p className="mt-1.5 text-xs text-(--muted)">
                Al abrir el aviso, llevará a esta ruta dentro de Talent Hub.
              </p>
            </div>
            {recipients.length === 0 && (
              <p className="text-sm text-(--muted)">
                No hay psicólogas activas para recibir avisos.
              </p>
            )}
            <ButtonsHub
              variant="primary"
              type="submit"
              disabled={sending || recipients.length === 0}
            >
              {sending ? "Enviando…" : "Enviar aviso"}
            </ButtonsHub>
          </form>
        </SurfaceCard>
      )}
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
                      {notification.titulo}
                    </h2>
                    <p className="mt-1 text-sm text-(--foreground)">
                      {notification.mensaje}
                    </p>
                    <time className="mt-2 block text-xs text-(--muted)" dateTime={notification.created_at}>
                      {formatDate(notification.created_at)}
                    </time>
                  </div>
                  <div className="flex items-center gap-2">
                    {notification.enlace && (
                      <Link
                        href={notification.enlace}
                        className="rounded px-2 py-1 text-sm font-medium text-(--color-tertiary) hover:underline"
                      >
                        Abrir
                      </Link>
                    )}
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
