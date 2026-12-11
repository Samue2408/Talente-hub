# AGENTS.md — Talent(e) Hub

Next.js 16 (App Router, RSC) + TypeScript + Tailwind v4 sobre **Cloudflare Workers** vía OpenNext.
D1 = base de datos, R2 = hojas de vida.

Este archivo contiene **reglas permanentes**: cómo se trabaja en este repo y qué restricciones no se rompen.
`PROJECT_CONTEXT.md` = visión, roles, reglas de negocio y criterios de diseño → **fuente de verdad del producto**.
`MEMORY.md` = **información temporal**: estado actual, migraciones aplicadas, decisiones recientes, próximos pasos.

## Inicio de cada tarea

- Lee **`PROJECT_CONTEXT.md`** y **`MEMORY.md`** antes de modificar nada.
- `PROJECT_CONTEXT.md` §9 es referencia histórica: verifícala contra el código antes de darla por cierta.
- El código y las migraciones verificadas prevalecen sobre memoria o documentación desactualizada.
- Revisa `git status` antes de tocar nada: hay trabajo sin commitear de sesiones anteriores que no es tuyo — **no lo descartes ni lo sobrescribas**.

## Ramas y despliegue

- **`main` es producción.** No se trabaja ni se commitea directamente en `main`.
- Una rama por tarea, desde `main` actualizado: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Commits temáticos y `push` a la rama. **El merge a `main` requiere autorización explícita**; si Cloudflare tiene Git integration activa, **hacer merge a `main` despliega**.
- Antes de proponer el merge: `tsc --noEmit`, `npm run build` y prueba manual del flujo tocado.
- `cmd /c npm run deploy` sigue siendo el despliegue manual y también requiere autorización. Al terminar, verifica que `main` coincida con lo desplegado.
- Prohibido `push --force` sobre `main` y reescribir su historia.
- `MEMORY.md` se actualiza en la misma rama.

## Memoria del proyecto

- `MEMORY.md` es la memoria de continuidad: estado real, decisiones con su justificación, errores a evitar y próximos pasos.
- Actualízalo **al terminar cada tarea**; es lo que permite que la próxima sesión arranque rápido.
- Mantenlo breve (≈50 líneas). Resume o elimina lo que ya no sirva.
- Contrasta la memoria con el repositorio cuando sea necesario; no la tomes como cierta a ciegas.
- Si una decisión se convierte en una regla permanente, propón incorporarla a `AGENTS.md`.
- No guardes claves, tokens, credenciales ni datos personales o sensibles.
- No elimines ni sobrescribas información de memoria o archivos de instrucciones sin leerlos y preservar lo que siga vigente.

## Comandos

```bash
cmd /c npm run dev        # next dev — usa la D1 local vía initOpenNextCloudflareForDev() (next.config.ts)
cmd /c npm run build      # next build (Turbopack) — incluye el typecheck
cmd /c npm run preview    # opennextjs-cloudflare build && preview → runtime real de Cloudflare
cmd /c npm run deploy     # deploy remoto — REQUIERE AUTORIZACIÓN
```

- **En este entorno, PowerShell bloquea los shims `.ps1`**: `npm`/`npx` fallan con `PSSecurityException`. Usa `cmd /c npm ...` o `node node_modules/<pkg>/bin/...`.
- **Typecheck suelto:** `node node_modules/typescript/bin/tsc --noEmit --incremental false` (no escribe `tsconfig.tsbuildinfo`).
- **No hay tests** (ni framework, ni script). Verificación = typecheck + build + prueba manual en `npm run dev`.
- **Comandos de migración D1** (`wrangler d1 migrations list/apply --local|--remote`): ver `MEMORY.md`.
- **Regenerar tipos de bindings** tras tocar `wrangler.jsonc`: `cmd /c npm run cf-typegen` (escribe `cloudflare-env.d.ts`, que está versionado).
- `wrangler dev` directo **no** funciona: `wrangler.jsonc` apunta a `main: .open-next/worker.js`, hay que construir OpenNext antes.
- **`npm run lint` está ROTO** (no lo asumas verde): `next lint` se eliminó en Next 16 (`Invalid project directory provided, no such directory: lint`) y `eslint.config.mjs` usa `FlatCompat`, que revienta con ESLint 9.39 (`Converting circular structure to JSON`).
  Fix verificado — `eslint-config-next@16` ya exporta flat config, no hace falta `FlatCompat`:
  ```js
  import nextVitals from "eslint-config-next/core-web-vitals";
  import nextTs from "eslint-config-next/typescript";
  export default [...nextVitals, ...nextTs];
  ```
  Ese config reporta 3 problemas preexistentes: `react-hooks/set-state-in-effect` en `src/components/theme-provider.tsx` y `src/app/(home)/usuarios/users-admin.tsx`, y `Image` sin usar en `src/app/page.tsx`.

## Arquitectura (cómo está cableado)

- **Request flow:** `src/middleware.ts` (edge; OpenNext **no** soporta `proxy.ts` de Next 16 porque se compila como middleware Node), el matcher **excluye `api`** y estáticos → `src/app/(auth)/login` público → grupo `src/app/(home)/*` protegido por `requirePageAuth()` en `(home)/layout.tsx`. `src/app/page.tsx` es **código muerto**: `next.config.ts` ya redirige `/` → `/dashboard` (308).
- **Cada API se auto-protege** (el middleware no las ve): `requireAuth()` / `requireRole(...)` de `src/lib/auth/authorization.ts`. `POST /api/setup/admin` es la excepción: se protege con `SETUP_SECRET` + guard de "ya existe un SUPERADMIN".
- **Sesiones:** `src/lib/auth/session.ts` (token aleatorio 32B → SHA-256 en `sesiones.token_hash`; cookie httpOnly/sameSite=strict; 1 día de expiración). `src/lib/auth/password.ts` = PBKDF2-SHA256 100k iteraciones, comparación constante. `src/lib/auth/login.ts` + `login-rate-limit.ts` = 5 intentos / 15 min por `hash(email|ip)`.
- **Acceso a datos:** siempre vía `getCloudflareContext()` de `@opennextjs/cloudflare` → `env.DB`. Reparto: `src/lib/db/candidates.ts`, `src/lib/users/users.service.ts`, `src/lib/session/sessions.service.ts`.
- **Ya preparado y sin usar** (listo para el paso de perfil/edición): `assertCandidateAccess`, `canAccessCandidate`, `AuthorizationError`, `authorizationErrorResponse` en `src/lib/auth/authorization.ts`.
- **UI:** primitivas reutilizables en `src/components/*-hub.tsx` + `data-table.tsx` / `candidates-table.tsx`; nunca dupliques una primitiva existente.
- **Sistema de diseño** en `src/app/globals.css`: `--brand` / `--brand-ink` (identidad constante en ambos temas: sidebar, botón primario, panel de login), `--color-primary` (tinta de títulos), `--color-tertiary` (acciones/enlaces), `--surface` / `--surface-muted` / `--border`, y semánticos `--color-danger` / `--color-success` / `--color-warning` con sus variantes `-soft` / `-border`. Las clases `.ui-panel`, `.ui-field-label` y `.ui-field-control` concentran la apariencia de tarjetas y campos.
- **Modo oscuro:** clase `.dark` en `<html>` (no `prefers-color-scheme`), gestionada por `theme-provider.tsx` (localStorage `talente-hub-theme`). El variante `dark:` de Tailwind se activa con `@custom-variant dark (&:where(.dark, .dark *));`; úsalo en lugar de condicionales de JS para estilos por tema.
- Accesibilidad: foco visible global (`--focus-ring`), `prefers-reduced-motion` respetado y contraste AA — el verde de marca **no** lleva texto blanco (usa sus tokens `-soft`/texto oscuro).
- Terminología pendiente de unificar: la BD y las rutas usan "candidatos" (`candidatos`, `/candidatos`), la UI usa "Aspirantes". Elige una y sé consistente.

## Reglas permanentes: propiedad y seguridad

Implementan `PROJECT_CONTEXT.md` §3, §4, §6, §7 y §11 — no las cambies ni las relajes:

- **Modelo de propiedad (no lo rompas):** `candidatos.creado_por_usuario_fk` (quién creó) ≠ `candidatos.propietario_psicologa_fk` (quién es responsable). El filtro de alcance vive en `candidateListScope()` (`src/lib/auth/authorization.ts`): PSICOLOGA → `c.propietario_psicologa_fk = ?`; SUPERADMIN → `1 = 1`; otros → `1 = 0`.
- Los candidatos sin propietaria los ve **solo SUPERADMIN** y **nunca** se autoasignan.
- **Valida permisos en el servidor en toda operación**; no basta con ocultar en la UI. Aplica el filtro de propiedad **en el SQL**, no en memoria.
- **No inventes ni cambies campos de la base** sin autorización explícita, ni inventes estados (p. ej. "contratado"/"archivado": esas columnas **no existen**, por eso el dashboard solo muestra total + recientes).
- **No modifiques migraciones ya aplicadas**; crea una nueva numerada y déjala pendiente de autorización. **No ejecutes migraciones remotas ni despliegues sin autorización.**
- Mantén separadas interfaz, servicios y acceso a datos; no reconstruyas lo que ya funciona ni debiles controles de seguridad para "hacer funcionar" algo.
- Regla pendiente de implementar: el email puede repetirse entre psicólogas pero debe ser **único dentro de los candidatos de una misma psicóloga** → hoy no hay índice único ni validación de duplicados.
