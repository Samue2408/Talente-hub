# Talent(e) Hub

Aplicación web para gestionar aspirantes recomendados en procesos de selección y bolsa de empleo. Permite centralizar perfiles, controlar la propiedad por psicóloga, administrar invitaciones y almacenar hojas de vida de forma privada.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind v4
- Cloudflare Workers con OpenNext
- Cloudflare D1 (`talente-hub-db`) para datos
- Cloudflare R2 (`talente-hub-cvs`) para hojas de vida

## Desarrollo local

> En PowerShell, usa `cmd /c npm ...` (los shims `.ps1` pueden estar bloqueados).

```bash
cmd /c npm install
copy .dev.vars.example .dev.vars
cmd /c npm run dev
```

- `npm run dev` inicia Next.js y habilita bindings locales de Cloudflare mediante `initOpenNextCloudflareForDev()`.
- No uses `wrangler dev` directo para la app: el Worker se construye con OpenNext (`.open-next/worker.js`).

## Variables locales

Define valores locales en `.dev.vars` (no se commitea). Base: `.dev.vars.example`.

- `NEXTJS_ENV=development`
- `SETUP_SECRET=...` (solo para el bootstrap inicial de `SUPERADMIN`, cuando no exista uno)

## Base de datos (D1)

Las migraciones están en `migrations/`.

- No modificar migraciones ya aplicadas.
- Las migraciones nuevas deben ser numeradas.
- **No ejecutar migraciones remotas ni despliegues sin autorización explícita.**

```bash
cmd /c npx wrangler d1 migrations list talente-hub-db --local
cmd /c npx wrangler d1 migrations list talente-hub-db --remote

cmd /c npx wrangler d1 migrations apply talente-hub-db --local   # solo con autorización
cmd /c npx wrangler d1 migrations apply talente-hub-db --remote  # solo con autorización
```

## Verificación

```bash
node node_modules/typescript/bin/tsc --noEmit --incremental false
cmd /c npm run build
```

> Nota: `npm run lint` actualmente usa `next lint`, que no está disponible en Next 16 en este proyecto; la verificación confiable por ahora es typecheck + build + prueba manual.

## Preview y despliegue

```bash
cmd /c npm run preview   # build OpenNext + preview local (runtime Cloudflare)
cmd /c npm run deploy    # build + deploy del Worker principal (requiere autorización)
```

El cron de expiración de invitaciones es un Worker separado (`wrangler.notifications.jsonc`) y se despliega aparte:

```bash
cmd /c npm run deploy:notification-expiration   # requiere autorización
```

## Estructura relevante

- `src/app/` — rutas App Router (`(auth)`, `(home)`, `api`, `invitacion`)
- `src/components/` — componentes UI reutilizables
- `src/lib/` — autenticación, acceso a datos, almacenamiento y utilidades
- `migrations/` — migraciones D1
- `wrangler.jsonc` — configuración del Worker principal (`talent-hub`)
- `wrangler.notifications.jsonc` — configuración del cron de notificaciones

## Documentación del proyecto

- `AGENTS.md` — reglas permanentes de trabajo
- `PROJECT_CONTEXT.md` — contexto y reglas de negocio
- `MEMORY.md` — estado actual y decisiones recientes
