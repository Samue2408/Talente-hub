"use client";

import { useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";
import IconsByName from "./iconsByName";
import ButtonsHub from "./buttons-hub";

const mainItems = [
  { name: "Resumen", icon: "house", link: "/dashboard" },
  { name: "Aspirantes", icon: "book-user", link: "/candidatos" },
];

const workspaceItems = [
  { name: "Notificaciones", icon: "bell", link: "/notificaciones" },
  { name: "Invitaciones", icon: "mail", link: "/invitaciones" },
  { name: "Soporte", icon: "life-buoy", link: "/soporte" },
];

const adminItems = [
  { name: "Catálogos", icon: "tag", link: "/catalogos" },
  { name: "Usuarios", icon: "user", link: "/usuarios" },
];

type SidebarProps = {
  isSuperAdmin?: boolean;
  user?: { nombres: string; apellidos: string; role: string };
};

function initials(nombres = "", apellidos = "") {
  const first = nombres.trim().charAt(0);
  const last = apellidos.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || "TH";
}

export default function Sidebar({ isSuperAdmin = false, user }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sections = [
    { label: "Mi espacio", items: mainItems },
    { label: "Herramientas", items: workspaceItems },
    ...(isSuperAdmin ? [{ label: "Administración", items: adminItems }] : []),
  ];

  return (
    <aside className="sticky top-0 z-30 flex w-full min-w-0 shrink-0 flex-col border-b border-white/15 bg-(--brand) text-(--brand-ink) dark:border-(--border) dark:bg-(--surface) dark:text-(--foreground) lg:h-dvh lg:w-60 lg:border-b-0 lg:border-r">
      <div className="flex h-16 items-center justify-between gap-3 px-4 lg:h-auto lg:px-5 lg:py-7">
        <Link href="/dashboard" aria-label="Ir al resumen" className="shrink-0 rounded-lg">
          <Image
            loading="eager"
            className="h-auto w-24 lg:w-full lg:max-w-[164px]"
            width={180}
            height={80}
            src="/logo_blanco.png"
            alt="Talent(e) Hub"
          />
        </Link>
        <ButtonsHub
          variant="brand"
          icon={mobileOpen ? "close" : "menu"}
          ariaLabel={mobileOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
          ariaExpanded={mobileOpen}
          ariaControls="main-navigation"
          onClick={() => setMobileOpen((open) => !open)}
          className="lg:hidden"
        />
      </div>

      <nav
        id="main-navigation"
        aria-label="Navegación principal"
        className={`${mobileOpen ? "flex" : "hidden"} absolute left-0 right-0 top-full max-h-[calc(100dvh-4rem)] flex-col gap-5 overflow-y-auto border-b border-white/15 bg-(--brand) px-3 pb-4 pt-4 shadow-lg dark:border-(--border) dark:bg-(--surface) lg:static lg:flex lg:min-h-0 lg:max-h-none lg:flex-1 lg:gap-6 lg:overflow-y-auto lg:border-0 lg:px-3 lg:pb-4 lg:shadow-none`}
      >
        {sections.map((section) => (
          <section key={section.label} aria-label={section.label}>
            <h2 className="mb-2 px-3 text-xs font-semibold text-(--brand-ink-soft) dark:text-(--muted)">
              {section.label}
            </h2>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.link || pathname.startsWith(`${item.link}/`);
                return (
                  <li key={item.name}>
                    <Link
                      href={item.link}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        isActive
                          ? "bg-white font-semibold text-(--brand) shadow-sm dark:bg-(--brand-soft) dark:text-(--color-primary)"
                          : "text-(--brand-ink-soft) hover:bg-white/10 hover:text-(--brand-ink) dark:text-(--muted) dark:hover:bg-(--surface-muted) dark:hover:text-(--foreground)"
                      }`}
                    >
                      <IconsByName
                        size={18}
                        strokeWidth={isActive ? 2.3 : 1.9}
                        name={item.icon}
                        className={isActive ? "text-(--color-tertiary)" : "group-hover:text-white dark:group-hover:text-(--color-primary)"}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {user && (
          <div className="mt-auto border-t border-white/15 pt-3 dark:border-(--border) lg:pt-4">
            <Link
              href="/configuracion"
              onClick={() => setMobileOpen(false)}
              aria-label={`Abrir configuración de ${user.nombres} ${user.apellidos}`}
              aria-current={pathname.startsWith("/configuracion") ? "page" : undefined}
              className={`group flex min-h-[3.75rem] items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-colors ${
                pathname.startsWith("/configuracion")
                  ? "border-white/30 bg-white/15 dark:border-(--border-strong) dark:bg-(--surface-muted)"
                  : "border-white/15 bg-white/5 hover:bg-white/10 dark:border-(--border) dark:bg-(--surface) dark:hover:bg-(--surface-muted)"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold tracking-wide text-(--brand-ink) dark:bg-(--brand-soft) dark:text-(--color-primary)"
              >
                {initials(user.nombres, user.apellidos)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-(--brand-ink) dark:text-(--foreground)">
                  {user.nombres} {user.apellidos}
                </span>
                <span className="block truncate text-xs text-(--brand-ink-soft) dark:text-(--muted)">
                  {user.role === "SUPERADMIN" ? "Superadmin" : "Psicóloga"}
                </span>
              </span>
              <IconsByName
                name="settings"
                size={16}
                strokeWidth={2}
                className="shrink-0 text-(--brand-ink-soft) group-hover:text-white dark:text-(--muted) dark:group-hover:text-(--color-primary)"
                aria-hidden="true"
              />
            </Link>
          </div>
        )}
      </nav>
    </aside>
  );
}
