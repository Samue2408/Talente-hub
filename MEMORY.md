# MEMORY.md — Talent(e) Hub

Continuidad del proyecto. Actualizar al terminar cada tarea. Máx. ~50 líneas.
Reglas permanentes → `AGENTS.md`. Visión y reglas de negocio → `PROJECT_CONTEXT.md`.

## Estado actual (verificado 2026-12-08)

- Next.js 16 + TS + Tailwind v4 sobre Cloudflare Workers (OpenNext). D1 = BD, R2 = CVs.
- Implementados y probados: login, sesiones, rate limit, protección de rutas, admin de psicólogas.
- Listado y alta de candidatos: implementados; el alta aún no se prueba con credenciales reales.
- Pendientes de código: perfil, edición, archivo, asignación/transferencia, invitaciones, CV en R2, dashboard avanzado.
- **Catálogos sembrados** (`0005`): nivel_academico 5, disponibilidades 3, cargos 8, tags 6.
- Sin CRUD de catálogos: hoy solo se cambian por SQL.
- **Pasada de diseño completada**: nuevo sistema de tokens, login partido (marca + formulario), shell con sidebar de marca constante, tablas sin caja anidada, formularios con foco/errores correctos y modo oscuro coherente.
- D1 local: 3 usuarios, 0 candidatos, 0 invitaciones, sesiones sin limpiar.

## Decisiones vigentes

- Roles, propiedad y alcance → `PROJECT_CONTEXT.md` §3–§4 y `AGENTS.md`; no reformular aquí.
- El filtro de propiedad va **en el SQL** (`candidateListScope`), nunca en memoria.
- Sin asignar ≠ SUPERADMIN: los candidatos sin propietaria solo los ve SUPERADMIN y no se reasignan solos.
- Superadmin crea candidatos con o sin propietaria, pero nunca es propietaria.
- No se agregan columnas (`archivado`, `contratado`) sin autorización → el dashboard solo muestra total + recientes.
- Seed con `INSERT OR IGNORE`: idempotente y respeta el `UNIQUE(nombre)`.
- **UI:** tokens y reglas en `AGENTS.md` §Arquitectura. `--brand` es fijo en ambos temas; los estados usan `-success` / `-warning` / `-danger` con fondos `-soft`.
- Errores siempre en rojo (`--color-danger`); el verde nunca lleva texto blanco.
- Pendientes: email único por propietaria y unificar "candidato" (BD/rutas) vs "aspirante" (UI).

## Migraciones y D1

```bash
cmd /c npx wrangler d1 migrations list talente-hub-db --local
cmd /c npx wrangler d1 migrations apply talente-hub-db --local   # solo con autorización
cmd /c npx wrangler d1 migrations apply talente-hub-db --remote  # NUNCA sin autorización
```

- Aplicadas en local: 0001, 0002, 0003, 0004, **0005_catalog_seed**; la remota sigue pendiente.
- `migrations/0003*`, `0004*` y `0005*` **sin commitear**, igual que casi toda la UI nueva.

## Errores a evitar

- `npm`/`npx` en PowerShell fallan (shims `.ps1`): usar `cmd /c npm ...`; `npm run lint` está roto (fix en `AGENTS.md`).
- El puerto 3000 puede tener otro dev server → `next dev` arranca en 3001. No mates el 3000.
- **`POST /api/setup/admin` siempre responde 401**: lee `process.env.SETUP_SECRET` en vez del binding; debería usar `getCloudflareContext().env.SETUP_SECRET`.
- `next build` y `next dev` comparten `.next`: el build puede interrumpir el dev server unos segundos.
- `src/app/page.tsx` es código muerto (`/` redirige a `/dashboard`).
- `assertCandidateAccess` y amigos siguen sin usarse: gancho para perfil/edición.
- Para revisar pantallas autenticadas: Chrome headless + CDP y una sesión temporal en la D1 **local** (borrarla después). Nunca en remoto.

## Próximos pasos

1. Prueba e2e del alta con credenciales reales (PSICOLOGA y SUPERADMIN; una psicóloga no debe ver ajenos).
2. Pantalla de administración de catálogos (SUPERADMIN).
3. Corregir `SETUP_SECRET` en `/api/setup/admin`.
4. Perfil `/candidatos/[id]` con `assertCandidateAccess`; edición reutilizando el formulario.
5. Asignación y transferencia conservando creador y `cv_object_key`.
6. Email único por propietaria → migración nueva, requiere autorización.
7. Invitaciones; hojas de vida en R2 (descarga validando permisos).
8. Archivo/estados → pedir autorización; luego dashboard avanzado.
