# Campos del formulario de auditoría

**Estado:** vigente · **Desde:** 2026-12-19, a petición del cliente · **Sustituye a:** «Rangos del formulario de auditoría» (DECISIONS §50 y §54)

## Decisión

1. **El formulario pide cinco datos:** servicio de interés, nombre, email, web y teléfono (opcional).
2. **No pregunta por dinero.** «Rango de facturación» y «Presupuesto mensual» se quitaron del panel, del servidor y del correo.
3. **El servidor ignora `revenue` y `budget` si llegan,** sin error: los manda una pestaña abierta desde antes del cambio y es una solicitud real. No se guardan ni salen en el correo.
4. **`siteSettings.revenueRanges` y `siteSettings.budgetRanges` siguen en el esquema de Sanity, ocultos y de solo lectura,** como `bannerEnabled`: conservan lo guardado. El build ya no los proyecta, ni los valida, ni los emite.

## Por qué

El cliente quiere un primer paso más suave. Preguntar la facturación y el presupuesto antes de hablar frena a quien solo quiere que le miren la web.

## Qué se descartó

- Dejarlos como opcionales: la pregunta sigue a la vista.
- Borrar los valores del dataset: no hace falta, y así se puede volver atrás.

## Se ha roto si…

- El panel vuelve a tener un campo de dinero (`AuditSection.test.tsx`, «what the audit form asks for»).
- El servidor rechaza una solicitud que trae `revenue` o `budget` (`validate.test.ts`).

## Afecta a

`src/components/AuditSection.tsx`, `src/app/auditSubmission.ts`, `server/validate.ts`, `server/renderEmail.ts`, `content/collections/siteSettings.collection.ts`, `sanity-studio/schemas/siteSettings.ts`
