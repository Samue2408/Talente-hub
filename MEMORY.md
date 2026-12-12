# MEMORY.md — Talent(e) Hub

Continuidad del proyecto. Actualizar al terminar cada tarea. Máx. ~50 líneas.
Reglas permanentes → `AGENTS.md`. Visión y reglas de negocio → `PROJECT_CONTEXT.md`.

## Estado actual (verificado 2026-12-12)

- Next.js 16 + TS + Tailwind v4 sobre Cloudflare Workers (OpenNext). D1 = BD, R2 = CVs.
- Implementados y probados manualmente: login, sesiones, rate limit, protección de rutas, admin de psicólogas.
- Flujo principal de aspirantes: listado con **búsqueda, filtros, paginación y edad calculada desde la fecha de nacimiento** (en tabla y ficha; el correo permanece solo en la ficha), alta, **ficha `/candidatos/[id]` y edición `/candidatos/[id]/editar`**.
- **Perfil:** género opcional controlado y una profesión manual de respaldo cuando no exista una opción CUOC; ambos se capturan en flujos internos e invitaciones.
- **Profesiones CUOC:** alta y edición guardan la relación en `candidatos_cuoc`; `denominacion` puede ser `NULL` al elegir una ocupación general. La profesión manual se guarda separada, sin código CUOC inventado.
- **Asignación y transferencia** (solo SUPERADMIN): tarjeta “Asignación” en la ficha, endpoint `PATCH /api/candidates/[id]/owner`. Conserva creador y hoja de vida; bloquea el cambio con 409 si la propietaria destino ya tiene ese correo.
- **Hojas de vida en R2**: adjuntar, reemplazar, descargar y eliminar desde la ficha (`/api/candidates/[id]/cv`). PDF/DOC/DOCX, máximo 10 MB; descarga privada validando propiedad.
- **404 propios**: página global (`src/app/not-found.tsx`) y dentro del shell (`(home)/not-found.tsx`); las fichas ajenas/inexistentes usan la variante del shell.
- **Regla de correo único por propietaria** implementada con índice `0006` (aplicado en local) + validación con 409.
- **Invitaciones de actualización**: la ficha crea enlaces de un solo uso (`/invitacion/[token]`, vigencia 7/14/30 días), el aspirante actualiza contacto, nivel, disponibilidad, cargos y tags sin iniciar sesión; se pueden revocar. Ruta pública en `middleware.ts`; token de 32 bytes hasheado en `invitaciones.token_hash`. Los endpoints API de token y revocación comparten el segmento `[id]` para evitar slugs dinámicos incompatibles en Next.js.
- SUPERADMIN administra el historial de invitaciones en `/invitaciones`; los enlaces perdidos se reemiten con un token nuevo (el token original no se puede recuperar del hash), revocando el anterior si seguía activo.
- **CRUD de catálogos** (solo SUPERADMIN): `/catalogos` con pestañas para niveles, disponibilidades, cargos y etiquetas; crear, renombrar y eliminar. La API vive en `/api/admin/catalogs[/[key][/[id]]]`. Un registro en uso no se puede borrar (409); los conteos de uso salen de `candidatos` y las tablas puente. Verificación local 13/13 + UI 5/5 (crear, renombrar y eliminar desde el navegador).
- Verificación automática: 17/17 del flujo, 15/15 de 404/filtros/paginación, 18/18 de asignación/transferencia, **30/30 de hojas de vida en R2**, **21/21 de invitaciones** y **13/13 de catálogos**.
- Retest manual en navegador (2026-12-12): alta/edición, edad, género y profesión manual; invitaciones de actualización y registro guardan esos campos; formulario de registro presenta la carga opcional de CV; filtros de género/profesión, orden ascendente/descendente, actualizar tabla y dashboard SUPERADMIN funcionan. Se limpiaron los registros QA. Un PATCH de invitación devolvió 404 HTML con el servidor anterior; tras detenerlo, limpiar `.next` y reiniciarlo, respondió 200.
- Dashboard psicóloga: total, disponibles inmediatamente y pendientes con `updated_at` anterior a 12 meses. Dashboard SUPERADMIN: total, sin asignar, psicólogas activas con distribución, invitaciones activas por vencer en 7 días y recientes; no agrega género ni contrataciones.
- Pendiente de código: archivo/estados (requieren columnas nuevas con autorización).
- Catálogos sembrados (`0005`): nivel_academico 5, disponibilidades 3, cargos 8, tags 6.
- Diseño unificado: inputs, selects, textareas y botones comparten altura de 44px y radio; tablas pasan a tarjetas en móvil.
- `InputsHub` permite habilitar opcionalmente el botón de mostrar/ocultar para campos `password` con `showPasswordToggle`.
- El sidebar conserva `--brand` en tema claro y usa `--surface` en tema oscuro.
- La tabla de usuarios ya no muestra la columna «Contraseña»; el correo y las acciones se acomodan en escritorio, y la vista móvil conserva las tarjetas.
- Restablecimiento de contraseña por SUPERADMIN genera una clave temporal, revoca sesiones y fuerza el cambio al iniciar sesión.
- Soporte e invitaciones generan notificaciones internas; SUPERADMIN puede enviar avisos dirigidos. La campana abre un panel con «Todas» y «Sin leer» y `/notificaciones` conserva el historial y el formulario administrativo.
- D1 local: 4 usuarios, 2 candidatos reales (id 1 Jefferson, propietaria 4; id 8 Ana Lucía, propietaria 9), 2 invitaciones (id 11 usada, id 12 activa).

## Decisiones vigentes

- **Ramas:** `main` = producción; cada tarea en `feat/…`, `fix/…`, `docs/…` o `chore/…`; merge a `main` solo con autorización explícita (si se activa Git integration, el merge despliega). Hoy el deploy es manual (`Source: Upload`).
- Roles, propiedad y alcance → `PROJECT_CONTEXT.md` §3–§4 y `AGENTS.md`; no reformular aquí.
- El filtro de propiedad va **en el SQL** (`candidateListScope`), nunca en memoria.
- Sin asignar ≠ SUPERADMIN: los candidatos sin propietaria solo los ve SUPERADMIN y no se reasignan solos.
- Superadmin crea candidatos con o sin propietaria, pero nunca es propietaria.
- **Asignación:** solo a psicólogas activas o a “sin asignar”; el correo único por propietaria también se valida al transferir. La propietaria actual se muestra aunque esté inactiva.
- **Hojas de vida:** privadas en R2 (`CVS_BUCKET`), clave `candidatos/{id}/{uuid}.{ext}`; el nombre original va codificado en `customMetadata.filename`. La descarga se sirve con `Content-Disposition: attachment` y `no-store`.
- **Invitaciones:** tabla `invitaciones` ya existía en `0001`; no requiere migración. Token de 32 bytes, solo se guarda su SHA-256; el enlace se muestra una sola vez. Consumir el token es un `UPDATE ... WHERE estado = 'active'` y los datos se escriben en un `batch` (si falla, el enlace vuelve a `active`). El correo único por propietaria también se valida aquí.
- No se agregan columnas (`archivado`, `contratado`) sin autorización → el dashboard solo muestra total + recientes.
- Seed con `INSERT OR IGNORE`: idempotente y respeta el `UNIQUE(nombre)`.
- **Catálogos:** unicidad por nombre **sin distinguir mayúsculas** validada en la app (el `UNIQUE` de SQLite sí distingue); renombrar afecta a todos los aspirantes que lo usan; borrar exige `usage = 0`.
- **UI:** tokens y reglas en `AGENTS.md` §Arquitectura. `--brand` es fijo en ambos temas; los estados usan `-success` / `-warning` / `-danger` con fondos `-soft`.
- **Controles:** `--control-height` (44px) y `--control-radius` son la única fuente para inputs, selects, textareas, filtros y botones; no introducir alturas ad hoc.
- **Tablas:** filtros y paginación (10 por página) se resuelven en cliente sobre el listado ya filtrado por SQL; búsqueda y filtros reinician la página. El botón «Actualizar» vive en el encabezado de cada `SurfaceCard` y refresca los datos sin recargar toda la página. Si el volumen crece, mover a SQL.
- Errores siempre en rojo (`--color-danger`); el verde nunca lleva texto blanco.
- Pendientes: unificar "candidato" (BD/rutas) vs "aspirante" (UI).

## Migraciones y D1

```bash
cmd /c npx wrangler d1 migrations list talente-hub-db --local
cmd /c npx wrangler d1 migrations apply talente-hub-db --local   # solo con autorización
cmd /c npx wrangler d1 migrations apply talente-hub-db --remote  # NUNCA sin autorización
```

- Aplicadas en local: 0001–0008 el 2026-12-11 y `0009_candidate_profile_fields.sql` con autorización del usuario. En remoto se aplicaron **0003, 0004, 0005 y 0006** el 2026-12-11 (0001/0002 ya estaban); 0009 sigue pendiente.
- `0009_candidate_profile_fields.sql` añade género y profesión manual opcionales.
- `0010_password_reset_support.sql` añade el cambio forzado de contraseña, tickets e historial/notificaciones; aplicada en local el 2026-12-12, pendiente remota.
- `0011_notification_center.sql` generaliza las notificaciones y conserva el historial de soporte; aplicada localmente el 2026-12-12, pendiente remota.
- Worker separado `talente-hub-notification-expiry` revisa diariamente las invitaciones vencidas a las 08:00 Colombia (13:00 UTC); prueba local con Wrangler 4.173.1 confirmó ejecución e idempotencia. No publicado; requiere autorización y migración remota antes del deploy.
- `0006` crea `ux_candidatos_email_propietario` sobre `lower(email), propietario_psicologa_fk` (NULL permite repetir en no asignados).
- **Primer despliegue hecho** el 2026-12-11: Worker `talente-hub`, URL `https://talente-hub.simm.workers.dev`, `SETUP_SECRET` cargado. La D1 remota está limpia salvo el SUPERADMIN copiado de local (`ing.maldonadom@outlook.com`, misma contraseña); no hay aspirantes ni invitaciones.

## Errores a evitar

- `npm`/`npx` en PowerShell fallan (shims `.ps1`): usar `cmd /c npm ...`; `npm run lint` está roto (fix en `AGENTS.md`).
- El puerto 3000 puede tener otro dev server → `next dev` arranca en 3001. No mates el 3000.
- `next build` y `next dev` comparten `.next`: el build puede interrumpir el dev server unos segundos.
- `src/app/page.tsx` es código muerto (`/` redirige a `/dashboard`).
- `assertCandidateAccess` ya se usa en ficha y edición (el filtro real sigue en el SQL).
- `POST /api/setup/admin` ya lee `SETUP_SECRET` desde `getCloudflareContext().env` (corregido).
- Para revisar pantallas autenticadas: Chrome headless + CDP y una sesión temporal en la D1 local (borrarla después). En remoto, solo con datos temporales y limpieza verificada.
- En dev local `object.writeHttpMetadata(headers)` de R2 falla (`Cannot stringify arbitrary non-POJOs`): usar la extensión de la clave para el `Content-Type` y `object.arrayBuffer()` para el cuerpo.
- **OpenNext no soporta `proxy.ts` de Next 16** (lo compila como middleware Node y aborta el build): usar `src/middleware.ts`, que sí genera middleware edge.
- Si `.open-next` queda bloqueado en Windows (EPERM al desplegar), el dev server suele tener un handle: desplegar desde un worktree con `node_modules` copiado (Turbopack rechaza un junction que sale del proyecto).
- Si una ruta nueva responde 404 con el dev server encendido (p. ej. tras crear/renombrar archivos), el manifiesto de Turbopack quedó viejo: parar el server, borrar `.next` y reiniciar. No confundir 404 HTML con el JSON del handler.

## Despliegue (criterio)

- **Cuándo:** con `tsc` + `build` verdes y las pruebas manuales locales cerradas (login, aspirantes, CV, invitaciones). No hace falta esperar al CRUD de catálogos ni al dashboard avanzado.
- **Antes:** `wrangler login`, backup `d1 export --remote`, revisar `migrations list --remote` y buscar correos duplicados por propietaria antes de aplicar `0006`.
- **Orden (con autorización):** backup → `migrations apply --remote` → secret `SETUP_SECRET` → `npm run deploy` → smoke tests.
- **Smoke tests:** login de ambos roles, listado/ficha, edición, asignación, subida y **descarga real de CV en R2**, crear/usar/revocar invitación y aislamiento entre psicólogas. Usar aspirantes de prueba y borrarlos al final.
- **Hecho en producción:** `/`, `/login`, `/dashboard` protegido, `/invitacion/[token]` público, APIs 401 sin sesión y ficha privada redirigida. Además, prueba e2e real **11/11**: listado, alta, ficha, crear/usar invitación, subir/descargar/eliminar CV en R2 y 401 sin sesión; los datos temporales se borraron.

## Próximos pasos

1. Entrar a producción con la cuenta copiada y crear las psicólogas reales desde Usuarios.
2. Probar el aislamiento entre psicólogas y una invitación real con un aspirante.
3. Dashboard avanzado; archivo/estados requiere autorización (columnas nuevas).
4. Rotar `SETUP_SECRET` (se reutilizó el de desarrollo) y definir dominio propio si hace falta.
5. Alinear `wrangler.jsonc`: el archivo local tiene `name: "talent-hub"` sin commitear, pero el Worker desplegado es `talente-hub` (decidir cuál queda).
