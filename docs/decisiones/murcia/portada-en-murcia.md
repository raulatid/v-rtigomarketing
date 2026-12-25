# La portada empieza en Murcia

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

La portada abre directamente sobre la Murcia real, de noche, nevando y en Navidad. El universo, la Tierra y el warp siguen en el repositorio detrás de `HOME_SCENE` (`src/home/homeScene.ts`): volver a ellos es cambiar un valor.

- **El primer plano es el de lejos**: la Catedral en el centro, el río delante y las Torres Fuertes detrás (`ENTRY` en `createCity.ts`), con la cámara ya en movimiento. Los dos carteles de carga (`public/city/poster*.webp`) son ese mismo fotograma ([pantalla de carga](pantalla-de-carga.md)).
- **Una sola petición: Contacto.** No hay auditoría. Los casos y los servicios terminan en ese mismo formulario, que en móvil para la ciudad mientras la tapa (`onCoverChange`).
- **Tres servicios, en este orden: GEO, SEO y Diseño web** (`src/home/offered.ts`), elegidos por título: el gestor de contenidos guarda más y sus identificadores ya no coinciden con lo que son.
- **Las secciones tienen dirección:** `/#servicios` y `/#casos` vuelan a su edificio en cuanto hay ciudad. Lo mismo si se pulsa en la cabecera mientras carga: queda marcado y se entra solo (`useAsked`). El panel lateral es solo para cuando no va a haber ciudad; Raúl lo tomó por un fallo al verlo durante la carga.
- **Sobre la ciudad no hay texto.** El `h1` está en el DOM y no se ve; los controles son iconos con su nombre accesible.
- **Si la gráfica suelta el lienzo, la portada lo intenta una vez más.** Al perder el contexto vuelve el cartel, se cierra la visita y a los 1,5 s se monta un lienzo nuevo desde cero; si también se pierde, queda el cartel con la cabecera, el blog y los formularios. Es distinto de la escena del universo ([fallos de WebGL](../render/fallos-de-webgl.md)), que no se restaura: aquí todo nace de `createCity` y `dispose`, y volver a crearlo sale gratis.
- **Las mallas de la ciudad sueltan su copia en memoria al subir a la gráfica** (`handOver` en `src/city/shape.ts`): unos 90 MB que un móvil no tiene de sobra. El suelo no, porque lo vuelve a leer el mobiliario.
- La ciudad es three.js sin R3F, con su propio renderer. No comparte nada con la del universo: por eso `createCity.ts` está en las excepciones de `checks/render-ownership.ts`.

**La noche es cerrada** (25-12-2026). Con el resplandor del principio el aire era un velo gris que parecía falta de nitidez y se comía las luces. Lo oscura que es se dice en un solo sitio, `src/city/nightSky.ts`: `NIGHT` (luz del cielo), `NIGHT_AIR` (color y espesor del aire) y `dusky()` para los cielos que cada sombreador lleva escritos. Lo que da luz no tiene número ahí: cuanto más oscuro lo de alrededor, más arde. Quien la cambie tiene que volver a sacar las seis láminas de carga (`scripts/murcia-city/plates.py`), o el telón se abre con un salto de claro a oscuro.

## Por qué

Lo pidió Raúl: entrar en Murcia sin esperas y que se reconozca. Acercar el primer plano se probó y se deshizo: desde lejos la ciudad impresiona más.

## Qué se descartó

- Empezar en el universo «de momento»: queda apagado, no borrado.
- Andar a pie: cuando se cruza Murcia por la calle, es en patinete.
- El patinete a la vista. El cliente pidió guardarlo el 23-12-2026: con `SCOOTER = false` (`src/home/homeScene.ts`) no hay botón ni se descarga nada suyo. El código se queda, probado, para volver a encenderlo con esa palabra.
- Fichas de casos y rótulos flotantes sobre los edificios.

## Se ha roto si…

- Al cargar se ve el universo, o el cartel no encaja con el primer fotograma.
- Aparece texto sobre la ciudad sin haber abierto un panel.
- Con movimiento reducido la cámara vuela sola.
- Tras `webglcontextlost` la pantalla queda en negro o en blanco en vez de enseñar el cartel.
- En las torres, un artículo con portada enseña ventanas de colores: su imagen no ha llegado. `/media/cover/` se pide sin `crossOrigin`; con él, el navegador manda `Origin` y Sanity responde 403 (`venues/board.test.ts`).

## Afecta a

`src/home/`, `src/city/createCity.ts`, `index.html`, `vite.config.ts` (plugin `homeScene`, precargas y presupuestos), `checks/render-ownership.ts`.
