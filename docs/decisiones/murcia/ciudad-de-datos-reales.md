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
- **Todo lo que pesa se calcula fuera de la página.** `cityWorker.ts` levanta la ciudad y `landmarksWorker.ts` talla los monumentos (más de un segundo de cuentas) mientras aún se descarga lo demás. `landmarks/` no importa three: sólo `raise.ts`, que convierte la piedra ya tallada en malla. El resto se construye por trozos y deja respirar a la página entre uno y otro (`breathe()` en `createCity.ts`).
- La ortofoto y las texturas se rehacen con `aerial.py` y `textures.py`, en la misma carpeta del script.

Los créditos van detrás del icono de información y no se pueden quitar: los exigen las licencias.

## Por qué

Una Murcia modelada a mano no se reconoce salvo en tres o cuatro edificios. Con las plantas y alturas del Catastro, las calles y los huecos son los de verdad.

## Qué se descartó

- Teselas fotorrealistas de terceros: coste por visita y condiciones que no permiten guardarlas.
- Luces de escena y posproceso: la luz de ocho mil farolas es una textura vista desde arriba.

## Se ha roto si…

- Un monumento sale dos veces o deja su solar vacío: su planta va en `MODELLED` y su función en `landmarks/index.ts`, siempre las dos.
- El fichero de `landmarksWorker` pasa de 400 KB: algo de `landmarks/` ha vuelto a importar three.
- Al cargar hay una pausa de más de un cuarto de segundo en un ordenador normal: un constructor nuevo va sin `breathe()` o debería ir en un worker.
- La barra de carga no llega al final: `BIN_BYTES` no coincide con el fichero.

## Afecta a

`scripts/murcia-city/`, `public/city/`, `src/city/`.
