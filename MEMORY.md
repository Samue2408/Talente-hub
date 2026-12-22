# MEMORY.md — Talent(e) Hub

Continuidad del proyecto. Actualizar al terminar cada tarea. Máx. ~50 líneas.
Reglas permanentes → `AGENTS.md`. Visión y reglas de negocio → `PROJECT_CONTEXT.md`.

## Estado actual (verificado 2026-12-15)

- Next.js 16 + TS + Tailwind v4 sobre Cloudflare Workers (OpenNext). D1 = BD, R2 = CVs.
- Flujos implementados: login/sesiones/rate limit, admin de psicólogas, aspirantes (lista/filtros/paginación/edad/ficha/edición), CUOC + profesión manual, género opcional, asignación/transferencia (SUPERADMIN), CV en R2, invitaciones (actualización/registro, revocar/reemitir), dashboard por rol, catálogos CRUD, notificaciones, soporte y restablecimiento forzado de contraseña.
- Migraciones `0001`–`0012`: aplicadas en **local y remoto**. `0013` y `0014`: aplicadas solo en **local** (pendientes en remoto; `0013` sí está en la D1 de preview). `0006` garantiza correo único por propietaria (`NULL` permite repetidos en no asignados).
- Producción: Worker activo `talent-hub` (`https://talent-hub.simm.workers.dev`, deploy manual). Worker legado `talente-hub` aún existe con build viejo; no usarlo. D1/R2 conservan nombre `talente-*` (`talente-hub-db`, `talente-hub-cvs`). `SETUP_SECRET` existe en `talente-hub` legado; falta confirmarlo/cargarlo en `talent-hub` (requiere autorización).
- Worker cron `talent-hub-notification-expiry` (13:00 UTC / 08:00 CO) existe en código/config pero **no está desplegado**.
- Remoto tiene datos reales (usuarios/aspirantes/invitaciones); no asumir que está limpio.

## Decisiones vigentes

- `main` = producción; trabajo en rama por tarea; merge/deploy/migraciones remotas solo con autorización explícita.
- Propiedad: `creado_por_usuario_fk` ≠ `propietario_psicologa_fk`; filtro de acceso siempre en SQL (`candidateListScope`). Sin asignar solo lo ve SUPERADMIN. Superadmin no es propietaria.
- Invitaciones: token aleatorio (32 bytes) guardado como SHA-256; consumo atómico (`estado='active'` + batch). Tabla ya existía en `0001`.
- CV: R2 privado, clave `candidatos/{id}/{uuid}.{ext}`, validación PDF/DOC/DOCX ≤10 MB, descarga `attachment` + `no-store`.
- No agregar columnas/estados (`archivado`, `contratado`) sin autorización. Catálogos: unicidad case-insensitive en app; no borrar si está en uso.
- UI: tokens `--brand/--surface/--color-*` en `globals.css`; controles 44px/`--control-radius`; errores en rojo. Pendiente: unificar “candidato” (BD/rutas) vs “aspirante” (UI).

## Cambios de esta rama (fix/audit-remediation, sin commit)

- Seguridad: no se permite desactivar al último SUPERADMIN activo (409); rate limit por IP en setup admin y consumo/CV público de invitaciones (reusa `login_rate_limits`).
- Naming: `wrangler.jsonc` service=`talent-hub`; cron renombrado a `talent-hub-notification-expiry`; paquete/evento/tema alineados a `talent-hub` (theme mantiene lectura de key legada `talente-hub-theme`).
- Tooling: `eslint.config.mjs` migrado a flat config de `eslint-config-next@16`; agregado `.dev.vars.example`. `tsc --noEmit` y `npm run build` pasan. README ya no es el starter genérico.
- Configuración: nueva ruta `/configuracion` (editar nombres/apellidos/teléfono; correo solo lectura) y cambio voluntario de contraseña con verificación de la actual (`/api/me/profile`, `/api/me/password`). Acceso desde el bloque de perfil del sidebar (avatar/nombre), no como ítem de módulo. Al crear psicólogas se genera contraseña temporal que se muestra una vez y se fuerza su cambio en el primer ingreso.
- Navegación: sidebar reorganizado en secciones, manteniendo fondo `--brand` en tema claro y `--surface` en oscuro; estados activo/hover respetan la paleta. Perfil inferior abre Configuración y el menú móvil conserva el desplegable.
- Migración `0012_user_profile_phone.sql` creada (columna `usuarios.telefono`, nullable). Aplicada en local y remoto.

## Rama actual: feat/candidate-document-location (sobre fix/audit-remediation)

- Aspirante: `tipo_documento` (CC/TI/CE/PPT), `numero_documento`, `departamento_codigo` y `ciudad_codigo` (DANE). Obligatorios al crear/editar y en invitaciones (registro y actualización).
- Catálogos JSON: `src/data/document-types.json`, `src/data/colombia.json` (33 departamentos, 1.122 municipios DANE) y helpers en `src/lib/candidate-catalogs.ts`. Reglas: CC/TI solo dígitos 6–11; CE/PPT alfanumérico 6–20 (mayúsculas, guiones intermedios); ciudad debe pertenecer al departamento.
- Documento único por psicóloga (misma regla que correo): validación en app + índice único parcial `ux_candidatos_documento_propietario`. También se valida al transferir propietaria y en invitaciones.
- Migración `0013_candidate_identity_location.sql`: columnas nullable con CHECK e índice; aplicada en local. Ficha muestra los datos; formularios con selects dependientes departamento→ciudad.
- Verificado: tsc, build y pruebas locales de API (alta/edición, duplicado 409, ciudad inválida 400, número inválido 400, PPT normalizado, invitación actualización y registro). Datos de prueba borrados.
- Invitación pública: sin campo ni catálogo de etiquetas (las asigna la psicóloga); al actualizar se conservan las etiquetas existentes y al registrarse el aspirante queda sin etiquetas. Ayuda de CV: "Súbela sin certificados y procura que tenga máximo 2 páginas" (invitación, formulario interno y gestor de CV).
- Campo de CV unificado: nuevo primitivo `src/components/cv-upload-hub.tsx` (fila con estado ya guardado en verde + descarga, ficha del archivo elegido con acciones Seleccionar/Cambiar/Quitar y notas de ayuda) usado en formulario interno crear/editar, invitación registro/actualización y gestor de la ficha. Reglas puras de formato movidas a `src/lib/storage/cv-format.ts` (reexportadas desde `cvs.ts`), con validación de extensión/tamaño también en cliente. Layout responsivo por container query (`@container` + `@md:`), no por viewport. Verificado con tsc, build y capturas en claro/oscuro/móvil y estado de error.
- Worker Previews (ramas/PRs): no heredan bindings de producción. Bloque `previews` en `wrangler.jsonc` usa D1 aislada `talente-hub-db-preview` (`8987ef15-112a-4b31-ba7b-76a4694893c9`), clon de producción con datos copiados y `0013` aplicada; R2/`IMAGES`/`WORKER_SELF_REFERENCE` siguen apuntando a recursos reales. `wrangler.preview-migrations.jsonc` apunta a la D1 de preview para `npx wrangler d1 migrations apply DB --remote --config wrangler.preview-migrations.jsonc`. Antes la Preview no tenía bindings (login 500).
- Enlaces abiertos de registro (`tipo='RegistroAbierto'`): `0014` agrega `max_usos/usos/sin_vencimiento` y `invitaciones_usos`. En `/invitaciones` (PSICOLOGA: los que creó; SUPERADMIN: todos) se crean con límite 1–10000 y vigencia 7/14/30 días o sin vencimiento, se desactivan/reactivan/amplían, se regenera el token (conserva usos y registrados) y se ven registrados. Consumo atómico (`usos+1` si `usos<max_usos`), estados `inactive`/`exhausted`; notificación a la dueña por registro. Endpoints `/api/open-invitations`, `/api/open-invitations/[id]`; `GET /api/admin/invitations` ahora también para PSICOLOGA con alcance propio. Verificado con tsc, build y pruebas locales (límite, concurrencia, conflicto sin consumir cupo, UI); datos temporales borrados.

## Operación / errores a evitar

- Limpieza de producción (2026-12-21, autorizada): se borraron los aspirantes 2–4 (con cargos/tags/CUOC), invitaciones 2–5 y los 2 CVs de R2 anteriores a hoy; se conservan usuarios y las invitaciones 6–8 creadas hoy. Backup temporal (SQL + CVs) en `%TEMP%\opencode\backup-talente-hub-2026-12-21`; borrarlo al confirmar que no se necesita.
- Comandos: usar `cmd /c npm ...` (PowerShell bloquea shims). `next build` y `next dev` comparten `.next`.
- D1 (con autorización): `cmd /c npx wrangler d1 migrations list|apply talente-hub-db --local|--remote`. Migraciones de la D1 de preview: `cmd /c npx wrangler d1 migrations apply DB --remote --config wrangler.preview-migrations.jsonc`.
- Revisar auth local: Chrome headless + CDP y sesión temporal en D1 local (borrarla). En remoto solo datos temporales y limpieza verificada.
- `src/app/page.tsx` es código muerto (`/` redirige a `/dashboard`). Si una ruta nueva da 404 con dev server activo, reiniciar y limpiar `.next`.
- En dev local, R2: no usar `writeHttpMetadata` (POJO issue); servir con `arrayBuffer()` y `Content-Type` por extensión.

## Pendientes

1. Con autorización: cargar `SETUP_SECRET` en Worker `talent-hub`, desplegar app y desplegar cron `talent-hub-notification-expiry`.
2. Decidir retiro/limpieza del Worker legado `talente-hub`.
3. Con autorización: aplicar `0013` y `0014` en remoto (`wrangler d1 migrations apply talente-hub-db --remote`) antes de desplegar código que las use; `0014` también en la D1 de preview si se prueba la rama.
4. Próximos de producto: dashboard avanzado/archivo-estados (requiere columnas/autorización), dominio propio y rotación de `SETUP_SECRET`.
5. Al terminar pruebas en Preview: decidir si se conserva `talente-hub-db-preview` o se elimina (`wrangler d1 delete talente-hub-db-preview`) y se revierte el binding en `wrangler.jsonc`.
