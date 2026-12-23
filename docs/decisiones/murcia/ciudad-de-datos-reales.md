# La ciudad sale de datos públicos, no de un modelo

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

`scripts/murcia-city/build_city.py` empaqueta la ciudad en `public/city/murcia.bin.gz` y `murcia.json.gz`, y el navegador la levanta en un worker (`src/city/cityWorker.ts`):

| Qué | De dónde | Licencia |
| --- | --- | --- |
| Planta, plantas, año y uso de cada edificio | Catastro (INSPIRE) | Reutilización con cita |
| Calles, sentidos, carriles, pasos, río, árboles, terrazas, paradas | OpenStreetMap | ODbL |
| Color de los tejados y parques | Ortofoto PNOA del IGN | CC BY 4.0 |
| Asfalto, ladrillo, revoco, nieve | ambientCG | CC0 |

Los edificios con nombre propio se construyen a mano sobre su planta real en `src/city/landmarks/`, uno por función. No hay ningún edificio de Vértigo en la ciudad.

- **Los tejados viejos son de teja.** El script da faldones a los edificios anteriores a 1950, de hasta seis plantas y con tejado rojizo en la ortofoto; los demás llevan azotea.
- **Todo lo que pesa se calcula fuera de la página.** `cityWorker.ts` levanta la ciudad y `landmarksWorker.ts` talla los monumentos, primero los trazos que se ven de lejos y luego el detalle ([carga por etapas](carga-por-etapas.md)). `landmarks/` no importa three: sólo `raise.ts`, que convierte la piedra ya tallada en malla. El resto se construye por trozos y deja respirar a la página entre uno y otro (`breathe()` en `createCity.ts`).
- La ortofoto y las texturas se rehacen con `aerial.py` y `textures.py`, en la misma carpeta del script.
- **La orilla del río no es el borde del agua.** El mapa dibuja el agua; el muro va detrás, con un paseo de tierra y matas en medio. `BANK`, en el script, dice cuántos metros a cada altura del río, medidos en la ortofoto; `WALK`, en `landmarks/riverside.ts`, reparte ese ancho entre paseo y talud. Los puentes se alargan hasta el muro.
- **Un edificio que se rehace a mano sin estar en `MODELLED`** se apunta en `landmarks/remade.ts` por su sitio, nunca por su número: el número cambia cada vez que se empaqueta la ciudad.
- Las pistas y piscinas del mapa viajan aparte (`pitches`, `pools`) y las pinta `courts.ts`.

### De dónde se bajan los edificios

El Catastro los da de dos formas: un fichero por municipio y un servicio por cuadrículas. El servicio solo devuelve el primer trozo de cada cuerpo (se pierden franjas de balcones) y a veces mete una página de error dentro de una respuesta que parece completa. Si se usa, cada respuesta tiene que empezar por `<?xml` y no contener «Object moved», y el total de cuerpos se compara con la ciudad anterior antes de sustituirla.

Los créditos van detrás del icono de información y no se pueden quitar: los exigen las licencias.

## Por qué

Una Murcia modelada a mano no se reconoce salvo en tres o cuatro edificios. Con las plantas y alturas del Catastro, las calles y los huecos son los de verdad.

## Qué se descartó

- Teselas fotorrealistas de terceros: coste por visita y condiciones que no permiten guardarlas.
- Luces de escena y posproceso: la luz de ocho mil farolas es una textura vista desde arriba.

## Se ha roto si…

- Un monumento sale dos veces o deja su solar vacío: su planta va en `MODELLED` y su función en `landmarks/index.ts`, siempre las dos.
- El fichero de `landmarksWorker` crece de golpe unos 500 KB: algo de `landmarks/` ha vuelto a importar three. Por sí solo crece unos 10 KB con cada monumento nuevo.
- Al cargar hay una pausa de más de un cuarto de segundo en un ordenador normal: un constructor nuevo va sin `breathe()` o debería ir en un worker.
- El río queda a ras del muro, sin paseo ni matas: la ciudad se ha empaquetado sin `BANK`, o `WALK` no suma lo mismo.
- La barra de carga no llega al final: `BIN_BYTES` no coincide con el fichero.

## Afecta a

`scripts/murcia-city/`, `public/city/`, `src/city/`.
