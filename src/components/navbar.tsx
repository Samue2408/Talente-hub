"use client";

import ButtonsHub from "@/components/buttons-hub";
import NotificationBell from "@/components/notification-bell";
import { useTheme } from "@/components/theme-provider";

interface LogoutResponse {
  success: boolean;
  message?: string;
}

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();

  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      const data = (await response.json()) as LogoutResponse;
      if (!response.ok) throw new Error(data.message ?? "No se pudo cerrar sesión");
      window.location.assign("/login");
    } catch {
      return;
    }
  }

  return (
    <nav
      aria-label="Controles de cuenta"
      className="sticky top-16 z-20 flex h-16 items-center justify-end gap-1.5 border-b border-(--border) bg-(--surface) px-4 sm:px-6 lg:top-0 lg:px-8"
    >
      <NotificationBell />
      <ButtonsHub
        variant="secondary"
        icon={theme === "dark" ? "sun" : "moon"}
        onClick={toggleTheme}
        ariaLabel={theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"}
      />
      <ButtonsHub
        variant="danger"
        icon="log-out"
        onClick={handleLogout}
        ariaLabel="Cerrar sesión"
      >
        <span className="hidden sm:inline">Cerrar sesión</span>
      </ButtonsHub>
    </nav>
  );
}
