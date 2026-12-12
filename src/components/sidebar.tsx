"use client";

import { useState } from "react";
import Image from "next/image";
import IconsByName from "./iconsByName";
import { usePathname } from "next/navigation";
import Link from "next/link";
import ButtonsHub from "./buttons-hub";

const items = [
  {
    name: "Resumen",
    icon: "house",
    link: "/dashboard",
  },
  {
    name: "Aspirantes",
    icon: "book-user",
    link: "/candidatos",
  },
  {
    name: "Soporte",
    icon: "life-buoy",
    link: "/soporte",
  },
  {
    name: "Notificaciones",
    icon: "bell",
    link: "/notificaciones",
  },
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
  const navItems = [
    ...items,
    ...(isSuperAdmin
      ? [
          { name: "Catálogos", icon: "tag", link: "/catalogos" },
          { name: "Invitaciones", icon: "mail", link: "/invitaciones" },
          { name: "Usuarios", icon: "user", link: "/usuarios" },
        ]
      : []),
  ];

  return (
    <aside className="sticky top-0 z-30 flex w-full min-w-0 shrink-0 flex-col bg-(--brand) text-(--brand-ink) dark:bg-(--surface) lg:h-dvh lg:w-56 lg:border-r lg:border-white/10 xl:w-60">
      <div className="flex h-16 items-center justify-between gap-3 px-4 lg:h-auto lg:px-5 lg:py-7">
        <Link href="/dashboard" aria-label="Ir al resumen" className="shrink-0 rounded-lg">
          <Image
            loading="eager"
            className="h-auto w-24 lg:mx-auto lg:w-full lg:max-w-[164px]"
            width={180}
            height={80}
            src="/logo_blanco.png"
            alt="Talent Hub"
          />
        </Link>
        <ButtonsHub
          variant="brand"
          icon={mobileOpen ? "close" : "menu"}
          ariaLabel={mobileOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
          ariaExpanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
          className="lg:hidden"
        />
      </div>

      <nav
        id="main-navigation"
        aria-label="Navegación principal"
        className={`${
          mobileOpen
            ? "flex"
            : "hidden"
        } absolute left-0 right-0 top-full flex-col gap-1 border-b border-white/15 bg-(--brand) px-3 pb-4 pt-1 shadow-2xl dark:bg-(--surface) lg:static lg:flex lg:flex-1 lg:border-0 lg:px-4 lg:pb-5 lg:pt-0 lg:shadow-none`}
      >
        {navItems.map((item) => {
          const isActive = pathname === item.link || pathname.startsWith(`${item.link}/`);
          return (
            <Link
              key={item.name}
              href={item.link}
              onClick={() => setMobileOpen(false)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-white font-semibold text-(--brand) shadow-sm"
                  : "text-(--brand-ink-soft) hover:bg-white/10 hover:text-(--brand-ink)"
              }`}
            >
              <IconsByName size={17} strokeWidth={isActive ? 2.4 : 2} name={item.icon} />
              <span>{item.name}</span>
            </Link>
          );
        })}

        {user && (
          <div className="mt-4 border-t border-white/15 pt-4 lg:mt-auto">
            <div className="flex items-center gap-3 px-1.5">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold tracking-wide text-(--brand-ink)"
              >
                {initials(user.nombres, user.apellidos)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-(--brand-ink)">
                  {user.nombres} {user.apellidos}
                </p>
                <p className="text-xs text-(--brand-ink-soft)">
                  {user.role === "SUPERADMIN" ? "Superadmin" : "Psicóloga"}
                </p>
              </div>
            </div>
          </div>
        )}
      </nav>
    </aside>
  );
}
