# Talent(e) Hub — Contexto del proyecto

## 1. ¿Qué es Talent(e) Hub?

Talent(e) Hub es una aplicación web para gestionar y organizar candidatos recomendados por una profesional de psicología que trabaja en procesos de selección de personal y bolsa de empleo.

El objetivo es construir una base de talento humano que permita registrar, consultar, organizar y mantener candidatos para futuras oportunidades laborales.

No busca ser un ATS completo ni reemplazar un sistema integral de selección. Su enfoque es facilitar la administración de candidatos y sus perfiles.

## 2. Objetivos principales

- Centralizar la información de los candidatos.
- Organizar perfiles para futuras oportunidades laborales.
- Permitir que cada psicóloga gestione sus propios candidatos.
- Facilitar la administración general de la base de talento.
- Permitir asignar y transferir candidatos entre psicólogas.
- Facilitar el registro y actualización de información mediante invitaciones.
- Almacenar hojas de vida de forma privada.
- Proteger la información personal y gestionar el consentimiento.

## 3. Roles y permisos

### PSICOLOGA

- Consultar sus propios candidatos.
- Registrar candidatos.
- Actualizar y gestionar sus candidatos.
- Organizar los perfiles según la información disponible.

Una psicóloga no puede consultar ni gestionar candidatos de otras psicólogas o candidatos sin asignar.

### SUPERADMIN

- Consultar todos los candidatos, incluidos los no asignados.
- Crear candidatos para cualquier psicóloga.
- Crear candidatos sin asignar.
- Asignar y transferir candidatos entre psicólogas.
- Administrar las cuentas de las psicólogas.

SUPERADMIN es un rol administrativo, no una propietaria de candidatos.

## 4. Reglas de propiedad

El sistema debe diferenciar:

- `creado_por_usuario_fk`: usuario que creó el registro.
- `propietario_psicologa_fk`: psicóloga responsable del candidato.

Son conceptos independientes.

Los candidatos sin propietaria deben permanecer sin asignar. No deben asignarse automáticamente a SUPERADMIN ni a otra persona.

Cada psicóloga solo puede consultar y gestionar candidatos cuya propietaria sea ella misma. SUPERADMIN puede consultar todos.

El correo electrónico puede repetirse entre psicólogas diferentes, pero debe ser único dentro de los candidatos de una misma psicóloga.

## 5. Funcionalidades previstas

### Gestión de candidatos
- Listado y consulta.
- Creación.
- Visualización del perfil.
- Edición.
- Archivo de candidatos.
- Asociación con cargos y etiquetas.
- Consulta de información académica y disponibilidad.
- Asociación con profesiones CUOC y una profesión manual de respaldo cuando no exista una opción adecuada en CUOC.
- Género opcional con opciones controladas; edad calculada desde la fecha de nacimiento, sin persistirla.
- Filtros de búsqueda por género y profesión, aplicados dentro del alcance de cada rol.

Se debe conservar la estructura de información que ya existe en el proyecto y en las migraciones. No inventar campos ni modificar el modelo sin justificarlo y solicitar autorización.

### Administración de psicólogas
- Crear usuarios con rol PSICOLOGA.
- Consultar usuarios.
- Activar y desactivar cuentas.

### Asignaciones y transferencias
SUPERADMIN podrá asignar candidatos sin propietaria y transferir candidatos entre psicólogas, conservando la información, el creador y los documentos asociados.

### Invitaciones
- Enlaces para registrar o actualizar información.
- Uso único.
- Fecha de vencimiento.
- Posibilidad de revocación.
- Asociación con el candidato y el proceso correspondiente.

### Hojas de vida
- Carga opcional de documentos.
- Almacenamiento privado en Cloudflare R2.
- Acceso mediante validación de permisos en el servidor.

### Dashboard
- **PSICOLOGA:** total, disponibles inmediatamente y pendientes de actualización (sin cambios por más de 12 meses).
- **SUPERADMIN:** total, aspirantes sin asignar, psicólogas activas con su distribución de aspirantes, invitaciones activas que vencen en los próximos 7 días y registros recientes.
- No mostrar estadísticas agregadas de género en el dashboard.
- No inventar el estado de “contratado”; requiere una regla de negocio y persistencia autorizadas.

## 6. Información de candidatos

Se debe respetar la estructura actual de la base de datos y sus relaciones.

No agregar, eliminar ni renombrar campos por iniciativa propia.

Antes de implementar funcionalidades nuevas, revisar las migraciones y los tipos existentes para identificar qué información está disponible.

El género es opcional y se limita a opciones controladas. La profesión manual es un único texto de respaldo, separado de `candidatos_cuoc`; nunca debe recibir un código CUOC inventado.

## 7. Privacidad y seguridad

- Validar permisos en el servidor en todas las operaciones.
- No confiar únicamente en la protección visual de las páginas.
- Aplicar filtros de propiedad en las consultas a la base de datos.
- Proteger los documentos almacenados en R2.
- Usar invitaciones de un solo uso y con vencimiento.
- Registrar el consentimiento para el tratamiento de datos personales.
- Tratar el género como dato opcional de perfil y usarlo para búsqueda individual; no presentarlo como estadística agregada.
- No exponer información de candidatos entre psicólogas.

## 8. Tecnologías

La arquitectura del proyecto utiliza:

- Next.js.
- TypeScript.
- Cloudflare Workers.
- OpenNext.
- Cloudflare D1 como base de datos.
- Cloudflare R2 para documentos privados.

## 9. Estado conocido del proyecto

Este apartado es una referencia histórica y debe contrastarse con el repositorio actual antes de continuar.

### Funcionalidades implementadas y probadas por el usuario
- Inicio de sesión.
- Autenticación y sesiones.
- Protección de rutas privadas.
- Administración de usuarios PSICOLOGA desde SUPERADMIN.
- Creación, listado, activación y desactivación de usuarios.

### Cambios técnicos realizados
- Migración `0001_initial.sql`: estructura inicial de la aplicación.
- Migración `0002_auth_and_ownership.sql`: autenticación y campo de creador.
- Migración `0003_login_rate_limits.sql`: limitación de intentos de inicio de sesión. Aplicada localmente por el usuario.
- Migración `0004_candidate_ownership.sql`: agrega `propietario_psicologa_fk`, nullable, con FK e índice. En el último estado reportado estaba creada, pero pendiente de aplicación local.

La migración 0004 no debe aplicarse automáticamente. Primero verificar su estado.

### Módulos pendientes o por verificar
- Listado funcional de candidatos con datos reales.
- Creación y edición de candidatos.
- Visualización del perfil.
- Archivo de candidatos.
- Asignación y transferencia.
- Invitaciones.
- Gestión de hojas de vida en R2.
- Dashboard con indicadores reales.

El último trabajo solicitado a otro agente fue implementar el listado y la creación de candidatos respetando el modelo actual. No se dispone todavía de un resultado confirmado de esa tarea. Verificar el código antes de asumir su estado.

## 10. Criterios de diseño

La interfaz debe ser:

- Minimalista.
- Limpia y profesional.
- Espaciosa y fácil de entender.
- Responsive.
- Consistente entre módulos.

Reutilizar los componentes existentes en `src/components` y los colores y tokens definidos en `global.css`.

Evitar duplicar componentes cuando ya exista uno que cumpla la función.

Verificar siempre el comportamiento del sidebar, la navegación y el desplazamiento de las páginas.

Los diseños de referencia pueden orientar el estilo visual, pero sus textos, cantidades y datos de ejemplo no representan requisitos funcionales.

## 11. Reglas para trabajar en el repositorio

- Antes de modificar código, inspeccionar el estado actual del repositorio.
- No reconstruir funcionalidades que ya existen.
- No eliminar ni reemplazar implementaciones funcionales sin justificación.
- No modificar migraciones que ya hayan sido aplicadas.
- Crear nuevas migraciones numeradas cuando sean necesarias y dejarlas pendientes de autorización.
- No ejecutar migraciones remotas ni desplegar a producción sin autorización.
- No debilitar controles de seguridad para hacer funcionar una funcionalidad.
- Mantener separadas las responsabilidades de interfaz, servicios y acceso a datos.
- Verificar TypeScript y build después de cambios relevantes.
- Realizar cambios pequeños, enfocados y fáciles de revisar.

## 12. Alcance del producto

Talent(e) Hub busca convertirse en una herramienta de gestión de talento humano centrada en la organización y conservación de candidatos recomendados, con control de propiedad, colaboración administrativa y protección de información personal.

La prioridad de desarrollo es terminar primero el flujo principal de gestión de candidatos. Las funcionalidades de asignación, invitaciones y documentos se desarrollarán sobre esa base. El dashboard se dejará para una etapa posterior.