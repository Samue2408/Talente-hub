# Talente Hub - Plataforma de Gestión de Candidatos Referidos

## 1. Descripción

Aplicación web privada para una psicóloga que trabaja en procesos de selección y desea administrar una base organizada de candidatos recomendados.

La plataforma permitirá almacenar información de candidatos, hojas de vida, etiquetas, observaciones e historial básico para facilitar la búsqueda de candidatos cuando surjan procesos de selección.

El producto NO es inicialmente una bolsa de empleo ni un ATS completo.

El concepto principal es un Banco de Talento Privado.

---

# 2. Objetivo

Permitir que la psicóloga pueda:

- Registrar candidatos referidos.
- Recibir hojas de vida mediante enlaces únicos.
- Organizar candidatos.
- Buscar candidatos rápidamente.
- Consultar sus hojas de vida.
- Registrar observaciones.
- Hacer seguimiento básico.
- Mantener información actualizada.
- Evitar duplicados.

---

# 3. Usuario principal

Durante el MVP existe un único usuario administrador:

La psicóloga.

No se implementarán inicialmente:

- Múltiples usuarios.
- Roles.
- Permisos avanzados.
- Multiempresa.

---

# 4. Plataforma

La aplicación será web.

Debe ser responsive y funcionar correctamente en:

- Desktop.
- Tablet.
- Mobile.

---

# 5. Concepto principal

El centro del sistema es el candidato.

NO se construirá inicialmente alrededor de vacantes.

Flujo conceptual:

Base de candidatos
→ llega una necesidad de selección
→ búsqueda dentro de la base
→ identificación de candidatos
→ contacto.

---

# 6. Registro de candidatos

Los candidatos no tendrán registro público permanente.

La psicóloga genera un enlace único de registro.

El enlace:

- Tiene un token seguro.
- Tiene fecha de expiración.
- Puede utilizarse una sola vez.
- Se invalida cuando el registro se completa.
- Se invalida cuando expira.
- Puede ser revocado manualmente por la psicóloga.

Flujo:

Psicóloga
→ genera enlace
→ comparte enlace
→ candidato abre enlace
→ sistema valida token
→ candidato completa formulario
→ candidato carga hoja de vida
→ acepta tratamiento de datos
→ envía formulario
→ sistema crea candidato
→ sistema invalida enlace.

---

# 7. Información del candidato

Información personal:

- Nombre completo.
- Tipo de documento.
- Número de documento.
- Fecha de nacimiento.
- Teléfono.
- Correo electrónico.
- Ciudad de residencia.

Información profesional:

- Profesión.
- Cargo principal.
- Área/categoría.
- Nivel académico.
- Años de experiencia.

Disponibilidad:

- Disponible inmediatamente.
- Disponible próximamente.
- No disponible.

Información adicional:

- Persona que recomendó al candidato.
- Etiquetas.
- Observaciones.
- Estado.

---

# 8. Hojas de vida

Las hojas de vida NO se almacenarán directamente en D1.

D1 almacenará únicamente los metadatos/referencia necesarios para identificar el archivo.

Los archivos se almacenarán en Cloudflare R2.

Formatos iniciales:

- PDF.
- DOC.
- DOCX.

Tamaño máximo recomendado:

5 MB por archivo.

Preferir PDF.

Los archivos deben mantenerse privados.

No crear copias innecesarias del archivo.

No generar thumbnails ni previews en el MVP.

---

# 9. Clasificación de cargos

Los cargos no serán exclusivamente texto libre ni exclusivamente una lista cerrada.

Se utilizará un sistema híbrido:

- Autocompletado.
- Cargos existentes como sugerencias.
- Posibilidad de registrar un nuevo cargo.

El sistema debe permitir normalizar cargos similares para facilitar búsquedas futuras.

Ejemplos:

"AUXILIAR ADMINISTRATIVO"
"Aux. Administrativo"
"auxiliar administrativo"

deben poder relacionarse con un cargo estándar.

---

# 10. Categorías

Existirán categorías generales.

Ejemplos:

- Administrativo.
- Comercial.
- Tecnología.
- Salud.
- Logística.
- Operativo.
- Financiero.
- Recursos Humanos.

La clasificación debe ser ampliable.

---

# 11. Etiquetas

Los candidatos pueden tener múltiples etiquetas.

Ejemplos:

- Bilingüe.
- Excelente actitud.
- Disponibilidad inmediata.
- Con vehículo.
- Muy recomendado.
- Referido de confianza.

La psicóloga podrá crear etiquetas personalizadas.

---

# 12. Estados

Estados iniciales:

- Activo.
- Contactado.
- En proceso.
- Contratado.
- Inactivo.
- Archivado.

Los estados podrán modificarse manualmente.

---

# 13. Archivado

Preferir archivar antes que eliminar.

La eliminación física de candidatos será excepcional.

El sistema debe conservar la posibilidad de recuperar candidatos archivados.

---

# 14. Observaciones

La psicóloga podrá agregar observaciones internas.

Cada observación debe conservar:

- Fecha.
- Autor.
- Contenido.

Las observaciones son información interna y no deben ser visibles para el candidato mediante enlaces de actualización.

---

# 15. Historial

Debe existir un historial básico del candidato.

Eventos posibles:

- Registro.
- Actualización.
- Contacto.
- Cambio de estado.
- Nueva observación.
- Actualización de hoja de vida.

El historial debe conservar fecha y tipo de evento.

---

# 16. Actualización de candidatos

La psicóloga podrá generar un enlace de actualización para un candidato existente.

Características:

- Token seguro.
- Uso único.
- Fecha de expiración.
- Asociado a un candidato existente.

El candidato podrá:

- Actualizar datos personales permitidos.
- Actualizar información profesional.
- Actualizar disponibilidad.
- Cargar una nueva hoja de vida.

La actualización NO debe crear un candidato nuevo.

---

# 17. Detección de duplicados

El sistema debe detectar posibles duplicados utilizando:

- Documento.
- Correo electrónico.
- Teléfono.

Ante una posible coincidencia:

- Mostrar advertencia.
- Evitar creación accidental.
- Permitir resolver el caso.

---

# 18. Búsqueda

La búsqueda es una funcionalidad central.

Debe permitir buscar por:

- Nombre.
- Documento.
- Correo.
- Teléfono.
- Ciudad.
- Cargo.
- Categoría.
- Experiencia.
- Estado.
- Disponibilidad.
- Etiquetas.

La interfaz debe permitir combinar filtros.

---

# 19. Perfil del candidato

El perfil debe mostrar:

- Información personal.
- Información profesional.
- Disponibilidad.
- Cargo.
- Categoría.
- Etiquetas.
- Estado.
- Referido por.
- Hoja de vida.
- Observaciones.
- Historial.

Acciones principales:

- Editar.
- Generar enlace de actualización.
- Agregar observación.
- Cambiar estado.
- Archivar.
- Ver/descargar hoja de vida.

---

# 20. Dashboard

Indicadores principales:

- Candidatos disponibles.
- Candidatos contratados.
- Pendientes de actualización.

También puede mostrar:

- Total de candidatos.
- Nuevos candidatos.
- Candidatos archivados.

El dashboard debe priorizar utilidad sobre gráficos innecesarios.

---

# 21. Actualización de información

Cada candidato tendrá:

- Fecha de creación.
- Fecha de última actualización.

El sistema debe identificar candidatos desactualizados.

Indicadores iniciales:

- Más de 6 meses.
- Más de 12 meses.
- Más de 24 meses.

---

# 22. Consentimiento

Antes de enviar el formulario, el candidato debe aceptar el tratamiento de datos personales.

Se debe conservar:

- Fecha de aceptación.
- Versión del consentimiento.

La implementación debe considerar la normativa aplicable de protección de datos personales.

---

# 23. Seguridad

Requisitos:

- Autenticación del administrador.
- Protección de rutas privadas.
- Tokens criptográficamente seguros.
- Expiración de enlaces.
- Uso único de enlaces.
- Protección de archivos.
- CV privados.
- No exponer directamente información sensible.
- Validación de archivos.
- Restricción de tamaño de archivos.

---

# 24. MVP - Fuera de alcance

No implementar inicialmente:

- Portal de empleo público.
- Gestión de vacantes.
- Postulación a vacantes.
- Pruebas psicotécnicas.
- Integración WhatsApp.
- Integración de correo.
- LinkedIn.
- Computrabajo.
- IA.
- Matching automático.
- Multiempresa.
- Facturación.
- Roles avanzados.

---

# 25. Futuro

Posibles funcionalidades futuras:

- Extracción automática de CV.
- Búsqueda semántica.
- Matching candidato-vacante.
- Ranking automático.
- Gestión de vacantes.
- Recordatorios.
- WhatsApp.
- Correo.
- Métricas de referidos.
- Portal de actualización.

La arquitectura debe permitir evolucionar hacia estas funciones sin sobrecomplicar el MVP.

---

# 26. Arquitectura técnica

Tecnologías principales:

- Next.js.
- TypeScript.
- Cloudflare Workers.
- Cloudflare D1.
- Cloudflare R2.
- GitHub.
- Wrangler.

Next.js será la aplicación web.

Cloudflare Workers será el runtime/backend.

D1 será la base de datos relacional.

R2 será el almacenamiento de hojas de vida.

---

# 27. Regla de arquitectura

NO crear un backend Node/Express separado.

NO crear un servidor independiente.

La lógica backend debe ejecutarse dentro del entorno de Cloudflare Workers compatible con Next.js.

---

# 28. D1

D1 será utilizado exclusivamente para datos estructurados.

Nunca almacenar archivos binarios de CV dentro de D1.

Los cambios de esquema deben manejarse exclusivamente mediante migrations.

Nunca modificar manualmente la estructura de D1 desde el dashboard como mecanismo normal de desarrollo.

---

# 29. Migrations

Todas las modificaciones del esquema de D1 deben crear una nueva migration.

Ejemplo:

migrations/
0001_initial.sql
0002_add_tags.sql
0003_add_candidate_status.sql

Nunca modificar una migration que ya haya sido aplicada a un entorno compartido.

Crear una nueva migration para cada cambio posterior.

Las migrations deben poder ejecutarse en:

- Desarrollo/local.
- Producción.

El proyecto debe incluir comandos npm claros para ambas operaciones.

No ejecutar migrations de producción automáticamente durante el desarrollo.

La aplicación debe mantener sincronizado el código de migrations con Git.

---

# 30. Entornos

Debe existir separación estricta entre:

DESARROLLO

- D1 local.
- R2 de desarrollo/local.

PRODUCCIÓN

- D1 producción.
- R2 producción.

Nunca utilizar datos reales de producción durante el desarrollo.

Nunca permitir que una prueba local pueda modificar o eliminar archivos de producción.

---

# 31. R2

Crear buckets separados para desarrollo y producción.

Ejemplo conceptual:

talento-cv-dev
talento-cv-prod

Los CV de producción deben permanecer privados.

No habilitar acceso público general al bucket.

El acceso debe realizarse mediante el backend y/o URLs temporales seguras.

---

# 32. Configuración

La configuración de infraestructura debe mantenerse en el repositorio mediante Wrangler.

Los nombres/IDs de recursos necesarios deben configurarse correctamente.

Los secretos NO deben almacenarse en Git.

Utilizar variables de entorno y secrets de Cloudflare cuando corresponda.

---

# 33. Git

GitHub será el repositorio principal.

Todo cambio importante debe realizarse mediante commits.

No trabajar durante largos períodos sin commits.

Las migrations forman parte del código y deben estar versionadas.

No subir:

- .env.
- secrets.
- tokens.
- contraseñas.
- credenciales.
- datos reales de candidatos.
- CV reales.

---

# 34. Reglas para Cursor

Cursor debe leer este archivo antes de implementar funcionalidades.

Cursor NO debe:

- Inventar funcionalidades fuera del alcance.
- Modificar decisiones de producto sin solicitar aprobación.
- Crear tablas sin revisar primero las entidades.
- Modificar D1 manualmente.
- Crear migrations destructivas sin advertirlo.
- Ejecutar cambios de producción automáticamente.
- Utilizar datos reales en desarrollo.
- Guardar CV dentro de D1.
- Exponer públicamente los CV.

Antes de implementar una funcionalidad que afecte arquitectura o base de datos:

1. Explicar el cambio.
2. Indicar archivos afectados.
3. Indicar impacto sobre D1/R2.
4. Esperar aprobación cuando el cambio sea estructural.

---

# 35. Filosofía de desarrollo

Priorizar:

- Simplicidad.
- Seguridad.
- Mantenibilidad.
- Buen UX.
- Bajo costo.
- Separación de responsabilidades.
- Código fácil de entender.

Evitar sobreingeniería.

No agregar dependencias innecesarias.

No implementar funcionalidades futuras antes de necesitarlas.

---

# 36. Orden recomendado de desarrollo

1. Configuración inicial.
2. Autenticación.
3. Infraestructura D1/R2.
4. Sistema de migrations.
5. Generación de enlaces.
6. Registro de candidatos.
7. Upload de CV.
8. Lista de candidatos.
9. Búsqueda y filtros.
10. Perfil de candidato.
11. Observaciones.
12. Estados.
13. Historial.
14. Actualización mediante enlace.
15. Dashboard.
16. Seguridad y validaciones.
17. Pruebas.
18. Deploy de producción.

---

# 37. Principio principal

La aplicación debe permitir que la psicóloga encuentre rápidamente candidatos adecuados dentro de su base privada de talento.

La métrica principal del producto es:

"Reducir el tiempo necesario para encontrar candidatos adecuados."