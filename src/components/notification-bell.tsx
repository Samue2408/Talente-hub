"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import { NOTIFICATIONS_UPDATED_EVENT } from "@/lib/notification-events";

type UnreadCountResponse = {
  unreadCount?: number;
  error?: string;
};

export default function NotificationBell() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadError, setLoadError] = useState(false);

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

  useEffect(() => {
    void refreshUnreadCount();
  }, [pathname, refreshUnreadCount]);

  useEffect(() => {
    const handleNotificationUpdate = () => void refreshUnreadCount();
    const intervalId = window.setInterval(() => void refreshUnreadCount(), 60_000);

    window.addEventListener("focus", handleNotificationUpdate);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationUpdate);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleNotificationUpdate);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleNotificationUpdate);
    };
  }, [refreshUnreadCount]);

  const label = loadError
    ? "No se pudieron cargar las notificaciones"
    : unreadCount > 0
      ? `Notificaciones, ${unreadCount} sin leer`
      : "Ver notificaciones";

  return (
    <span className="relative inline-flex">
      <ButtonsHub
        href="/notificaciones"
        variant="secondary"
        icon="bell"
        ariaLabel={label}
        title={label}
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
    </span>
  );
}
