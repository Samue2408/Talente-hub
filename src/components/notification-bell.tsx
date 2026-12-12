"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import type { AppNotification } from "@/lib/db/notifications";
import { NOTIFICATIONS_UPDATED_EVENT } from "@/lib/notification-events";

type UnreadCountResponse = {
  unreadCount?: number;
  error?: string;
};

type NotificationListResponse = {
  notifications?: AppNotification[];
  unreadCount?: number;
  error?: string;
};

type NotificationTab = "all" | "unread";

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export default function NotificationBell() {
  const pathname = usePathname();
  const router = useRouter();
  const containerRef = useRef<HTMLSpanElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("all");
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [panelError, setPanelError] = useState("");
  const [markingId, setMarkingId] = useState<number | null>(null);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const response = await fetch("/api/notifications?summary=1", { cache: "no-store" });
      const data = (await response.json()) as UnreadCountResponse;
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudieron cargar las notificaciones");
      }
      if (
        typeof data.unreadCount !== "number" ||
        !Number.isSafeInteger(data.unreadCount) ||
        data.unreadCount < 0
      ) {
        throw new Error("Respuesta inválida al cargar las notificaciones");
      }

      setUnreadCount(data.unreadCount);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setPanelError("");
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = (await response.json()) as NotificationListResponse;
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudieron cargar las notificaciones");
      }

      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
      setLoadError(false);
    } catch (error) {
      setPanelError(
        error instanceof Error ? error.message : "Error inesperado",
      );
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUnreadCount();
  }, [pathname, refreshUnreadCount]);

  useEffect(() => {
    const handleNotificationUpdate = () => {
      void refreshUnreadCount();
      if (isOpen) void loadNotifications();
    };
    const intervalId = window.setInterval(handleNotificationUpdate, 60_000);

    window.addEventListener("focus", handleNotificationUpdate);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationUpdate);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleNotificationUpdate);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationUpdate);
    };
  }, [isOpen, loadNotifications, refreshUnreadCount]);

  useEffect(() => {
    if (isOpen) void loadNotifications();
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  async function openNotification(notification: AppNotification) {
    if (markingId !== null) return;

    if (!notification.leida_at) {
      setMarkingId(notification.id);
      setPanelError("");
      try {
        const response = await fetch(`/api/notifications/${notification.id}`, {
          method: "PATCH",
        });
        const data = (await response.json()) as { error?: string };
        if (!response.ok) {
          throw new Error(data.error ?? "No se pudo actualizar la notificación");
        }

        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, leida_at: new Date().toISOString() }
              : item,
          ),
        );
        setUnreadCount((current) => Math.max(0, current - 1));
        window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
      } catch (error) {
        setPanelError(
          error instanceof Error ? error.message : "Error inesperado",
        );
        return;
      } finally {
        setMarkingId(null);
      }
    }

    if (notification.enlace) {
      setIsOpen(false);
      router.push(notification.enlace);
    }
  }

  const visibleNotifications = notifications
    .filter((notification) => activeTab === "all" || !notification.leida_at)
    .slice(0, 8);
  const label = loadError
    ? "No se pudieron cargar las notificaciones"
    : unreadCount > 0
      ? `Notificaciones, ${unreadCount} sin leer`
      : "Notificaciones";

  return (
    <span ref={containerRef} className="relative inline-flex">
      <ButtonsHub
        variant="secondary"
        icon="bell"
        ariaLabel={label}
        title={label}
        ariaExpanded={isOpen}
        ariaControls="notification-popover"
        onClick={() => setIsOpen((current) => !current)}
      />
      {(unreadCount > 0 || loadError) && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -right-0.5 -top-0.5 grid place-items-center rounded-full ring-2 ring-(--surface) ${
            loadError
              ? "size-4 bg-(--color-danger-soft) text-[10px] font-bold leading-none text-(--color-danger)"
              : "size-2.5 bg-(--color-tertiary)"
          }`}
        >
          {loadError ? "!" : null}
        </span>
      )}
      {isOpen && (
        <section
          id="notification-popover"
          aria-label="Notificaciones"
          className="absolute right-0 top-[calc(100%+0.75rem)] z-50 flex max-h-[min(34rem,calc(100dvh-6rem))] w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[var(--radius-panel)] border border-(--border) bg-(--surface) shadow-[var(--shadow-panel)]"
        >
          <header className="flex items-start justify-between gap-3 px-4 pb-3 pt-4">
            <div>
              <h2 className="text-base font-semibold text-(--color-primary)">
                Notificaciones
              </h2>
              <p className="mt-1 text-xs text-(--muted)">
                {unreadCount} sin leer
              </p>
            </div>
            <ButtonsHub
              variant="ghost"
              icon="refresh-cw"
              onClick={() => void loadNotifications()}
              disabled={loading}
              ariaLabel="Actualizar notificaciones"
            />
          </header>

          <div
            role="tablist"
            aria-label="Filtrar notificaciones"
            className="flex gap-2 border-b border-(--border) px-4 pb-3"
          >
            {([
              ["all", "Todas", notifications.length],
              ["unread", "Sin leer", unreadCount],
            ] as const).map(([tab, title, count]) => (
              <button
                key={tab}
                id={`notification-tab-${tab}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls="notification-tab-panel"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? "bg-(--brand-soft) text-(--color-primary)"
                    : "text-(--muted) hover:bg-(--surface-muted) hover:text-(--color-primary)"
                }`}
              >
                {title} <span className="ml-1 text-xs">{count}</span>
              </button>
            ))}
          </div>

          <div
            id="notification-tab-panel"
            role="tabpanel"
            aria-labelledby={`notification-tab-${activeTab}`}
            className="min-h-32 flex-1 overflow-y-auto"
          >
            {panelError ? (
              <p role="alert" className="px-4 py-6 text-sm text-(--color-danger)">
                {panelError}
              </p>
            ) : loading && notifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-(--muted)">
                Cargando notificaciones…
              </p>
            ) : visibleNotifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-(--muted)">
                {activeTab === "unread"
                  ? "No tienes notificaciones sin leer."
                  : "Todavía no tienes notificaciones."}
              </p>
            ) : (
              <ul>
                {visibleNotifications.map((notification) => (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() => void openNotification(notification)}
                      disabled={markingId !== null}
                      className="flex w-full gap-3 border-b border-(--border) px-4 py-3 text-left transition-colors hover:bg-(--surface-muted) disabled:opacity-60"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          notification.leida_at
                            ? "bg-transparent"
                            : "bg-(--color-tertiary)"
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-(--color-primary)">
                          {notification.titulo}
                        </span>
                        <span className="mt-1 block line-clamp-2 text-sm text-(--foreground)">
                          {notification.mensaje}
                        </span>
                        <time
                          className="mt-1.5 block text-xs text-(--muted)"
                          dateTime={notification.created_at}
                        >
                          {formatDate(notification.created_at)}
                        </time>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="border-t border-(--border) px-4 py-3 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push("/notificaciones");
              }}
              className="text-sm font-semibold text-(--color-tertiary) hover:underline"
            >
              Ver todas
            </button>
          </footer>
        </section>
      )}
    </span>
  );
}
