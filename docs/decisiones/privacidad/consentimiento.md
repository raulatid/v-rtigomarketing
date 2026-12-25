# Consentimiento

**Estado:** vigente · **Desde:** 2026-09-05 (`3bec60b`); dos categorías desde el 2026-09-15 (`7503c3a`); versión actual desde el 2026-09-25 (`341f464`); el banner es un mantecado en su papel desde el 2026-12-23 · **Sustituye a:** DECISIONS §35 en todo lo que no cubre [Nada interactivo hasta `site`](../intro/nada-interactivo-hasta-site.md) (registro, categorías, versión, panel); `docs/archivo/content/cookie-preferences.md`

Cuándo y dónde aparece el banner (al llegar a `site`, no modal, sin Escape) está en [Nada interactivo hasta `site`](../intro/nada-interactivo-hasta-site.md). Aquí está qué guarda y qué decide.

## Decisión

1. **Un único registro versionado en `localStorage`** (`CONSENT_STORAGE_KEY` y `CONSENT_VERSION` en `src/app/consent.ts`). Se lee con tolerancia: un registro de otra versión, malformado o escrito a mano se lee como «sin preguntar», nunca como un fallo. Subir `CONSENT_VERSION` vuelve a preguntar a todo el mundo.
2. **Dos categorías opcionales e independientes, desactivadas por defecto:**
   - `preferences`: la memoria de la intro (`vertigo:intro`). Retirarla la borra en el acto, también si se retira desde el blog o desde otra pestaña;
   - `analytics`: los proveedores de [analítica](analitica.md).
   Las necesarias (el propio registro y la música que el visitante activa o desactiva) no se preguntan.
3. **Todo proveedor depende de este módulo para cargar y para retirarse** (`hasConsent`, `subscribeConsent`). Cada proveedor nuevo exige actualizar la política de cookies y subir `CONSENT_VERSION`: un «sí» dado a una lista de proveedores más corta no vale para una más larga.
4. **Las elecciones se sincronizan entre pestañas** por el evento `storage`, que `consent.ts` reenvía a todos los suscriptores.
5. **El banner se monta dos veces, una por superficie, sobre el mismo registro:** dentro de `.app__scene` (`src/home/MurciaHome.tsx`, `src/App.tsx`) y dentro de `.blog-surface` (`src/blog/BlogSurface.tsx`, `idPrefix="blog-consent"`), cada una bajo su propio `LegalPanel`. Una elección en cualquiera de las dos cierra ambas. Su capa está en `consentBanner.css`, que importa el propio componente porque el blog no carga `styles.css`.
6. **El banner tiene dos botones del mismo peso, Rechazar todas y Aceptar todas**, que fijan las dos categorías a la vez, y un enlace «Configurar» que abre el documento legal `cookies`. Rechazar tiene que ser tan fácil como aceptar.
   Los dos son el mismo botón dos veces, del mismo ancho en cualquier pantalla (`minmax(0, 1fr)`), con la misma tinta y a un clic.
   **Cada respuesta tiene su propio final y los dos duran lo mismo** (`LASTS` en `src/components/consent/play.ts`): al rechazar, el papel vuelve a envolver el dulce y salta entero a la esquina; al aceptar, alguien le da un bocado, el papel se va de un tirón y salta lo que queda. Si se cambia uno, se cambia el otro: ninguno puede ser más vistoso.
7. **Dentro del documento `cookies`, `CookiePreferences` edita borradores:** solo «Guardar», «Aceptar todas» o «Rechazar todas» persisten. Cerrar sin guardar descarta el borrador. La política va plegada debajo.
8. **Con una elección guardada, en la esquina queda un botón** que abre el mismo panel: el dulce envuelto si no se permitió nada opcional, mordido si se permitió algo (`data-kept`), con «Cookies y preferencias» al pasar por encima o llegar con el teclado. Es el único acceso a la política una vez contestado, así que se puede cambiar o retirar el consentimiento en cualquier momento. Si la elección se hizo desde el banner, el foco pasa a ese botón cuando el banner se va (desde el 2026-11-24, auditoría de accesibilidad F13): el botón pulsado se desmonta con él y el foco caía a `<body>`. Si el foco se fue a otra parte mientras el banner salía, se queda allí.
9. **Si el almacenamiento falla, la elección vive en memoria durante la sesión** y se vuelve a preguntar en la siguiente visita.
10. **Los textos del banner y del panel son contenido:** `COOKIE_COPY` en `src/content/site.ts`, con los campos, sus límites y sus valores por defecto en `COOKIE_COPY_FIELDS` (`src/content/cookieCopy.ts`). En el Studio se editan en Ajustes del sitio → «Cookies y preferencias»; la política, en el documento legal `cookies`. Un documento sin ese objeto recibe los valores por defecto en el build. Cambiar los textos no cambia el comportamiento de las categorías ni instala nada, y llega a la web con el siguiente build.

11. **El aviso son dos mitades.** `ConsentBanner.tsx` pone el texto, los botones y la elección, y se basta solo. El papel y el dulce se dibujan debajo, en un lienzo 2D que trabaja en su propio hilo (`src/components/consent/`), se descargan solo cuando hay algo que preguntar y no cargan nada opcional. Sin ellos (navegador sin `OffscreenCanvas`, descarga fallida, más de 4 s de espera) la misma región sale sobre un papel hecho con CSS. Tocar el dulce lo hace saltar y no responde a nada. El dulce no es una foto: lo dibuja `scripts/consent-art/sweet.cpp`.
12. **Sale cuando la página ya se ve:** en la portada, con la ciudad lista (`.home-city[data-ready='true']`) o dada por perdida, y siempre con la pestaña a la vista. Llegar con el teclado mientras el papel se abre lo deja abierto en el acto. Con movimiento reducido aparece abierto y se va sin vuelos. **Lo que se puede leer nunca se dibuja basto:** desde que asoma la primera palabra (`LEGIBLE`) hasta que se cierra, dos puntos por píxel (`SHARP` en `stageWorker.ts`). Un equipo que no llega pierde el temblor final del papel, no la nitidez; la resolución solo baja mientras vuela o se enrolla.
13. **En pantallas táctiles el papel llega ya abierto** (`data-whole`): se dibuja una vez y lo mueve el navegador con una animación de `transform`, 1,5 s después de verse la ciudad. Desenvolverlo a la vista son casi tres segundos de dibujo punto a punto en el procesador, justo cuando a un teléfono le está llegando la ciudad, y se notaba un parón. Las dos respuestas siguen teniendo su final dibujado, iguales de largas.
14. **En la portada la analítica se carga 3 s después de pulsar «Aceptar todas»** (`grace` en `startGoogleAnalytics` y `startVercelInsights`), para que no pare la animación de esa misma pulsación. Con un sí ya guardado se carga al momento. Si se retira antes de los 3 s, no llega a cargarse nada.

## Por qué

- El cliente exige un banner y quiere Google Analytics. Desde el 2026-09-18 hay analítica real detrás de la categoría, así que es un banner de consentimiento, no un aviso informativo.
- La memoria de la intro también es almacenamiento en el dispositivo (LSSI, art. 22.2), aunque no identifique a nadie; por eso tiene su propia categoría y no va con las necesarias.
- `localStorage` y no una cookie: ningún servidor lee la elección, y una cookie viajaría en cada petición a `/api/*` y necesitaría caducidad y renovación.
- El papel se dibuja punto a punto y no con vídeo ni con WebGL: el texto impreso es el de verdad, editable desde el Studio y a cualquier ancho, y la portada ya ocupa la gráfica con la ciudad. En reposo encima va el texto de la página, en el mismo sitio y con la misma tinta, así que se selecciona, se amplía y se lee con un lector de pantalla.
- La versión en el registro es la forma de volver a preguntar cuando cambia lo que se pregunta.

## Qué se descartó

- Una cookie para guardar la elección.
- Una sola categoría global (la versión anterior a `7503c3a`).
- Fijar las categorías por separado desde el banner: eso es trabajo del panel.
- Un final vistoso solo al aceptar, o el dulce como botón de aceptar: empujan hacia una respuesta.

## Se ha roto si…

- Un script de proveedor carga sin `analytics: true` en el registro vigente (`googleAnalytics.test.ts`, `vercelInsights.test.ts`).
- `vertigo:intro` sobrevive a una retirada de `preferences`, o la retirada no llega a otra pestaña (`consent.test.ts`; `e2e/consent.spec.ts`, «saves categories independently and synchronizes withdrawal across tabs»).
- Un registro de otra versión no vuelve a preguntar (`e2e/consent.spec.ts`, «a record of another version asks again»).
- El blog en frío no lleva su propia copia del banner (`e2e/consent.spec.ts`, «the cold blog carries its own copy, and its link opens the policy»).
- `src/intro-draw/returningVisitor.ts` y `src/app/consent.ts` discrepan sobre quién vuelve (`returningVisitor.test.ts`).
- Los dos botones dejan de medir lo mismo, o un final dura más que el otro (revisión a la vista; sin test).
- La tinta del texto (`--ink` en `consentBanner.css`) y la del papel (`INK` en `consent/painter.ts`) dejan de ser la misma: se nota el relevo al terminar de abrirse.
- La política de cookies deja de explicar cómo retirar el consentimiento (revisión del texto; sin test).

## Afecta a

`src/app/consent.ts`, `src/components/ConsentBanner.tsx`, `src/components/consentBanner.css`, `src/components/consent/`, `public/textures/consent/`, `src/components/CookiePreferences.tsx`, `src/components/LegalPanel.tsx`, `src/content/cookieCopy.ts`, `src/content/site.ts`, `content/collections/siteSettings.collection.ts`, `sanity-studio/schemas/siteSettings.ts`, `src/app/introSeen.ts`, `src/intro-draw/returningVisitor.ts`, `src/App.tsx`, `src/blog/BlogSurface.tsx`, `playwright.config.ts`
