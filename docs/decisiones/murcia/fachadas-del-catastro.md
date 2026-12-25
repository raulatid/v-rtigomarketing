# Cada fachada, la suya

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

Cada edificio lleva una ficha de fachada: material y color, segundo material y dónde va, orden de ventanas, balcones y miradores de la planta tipo, barandilla, persianas, toldos y bajo. Se leyeron, una a una, de las fotos de fachada que publica el Catastro para unos 1.900 edificios: los de menos de 700 m del centro y los que más se ven en los vuelos a la plaza de toros y a Torres Fuertes, y viven en `scripts/murcia-city/fachadas.jsonl` por referencia catastral.

- **Las fotos no se guardan ni se publican.** Solo queda lo apuntado: colores, materiales y orden de huecos.
- Un edificio sin foto lleva la ficha de uno fotografiado de su época, altura y tipo. El cristal, la chapa y los muros ciegos no se prestan: son de un solo edificio.
- `facades.py` empaqueta cada ficha en 48 bytes. El sombreador de las paredes la lee como textura y los balcones cercanos leen los mismos bytes (`src/city/facades.ts`). Las cuentas de los dos tienen que ser las mismas.
- Los rótulos de las tiendas son oficios inventados: ninguna marca real.

## Por qué

Con las plantas reales y las fachadas sorteadas, las calles medían lo que miden pero no eran las de Murcia.

## Qué se descartó

- Pegar las fotos en las paredes: tienen gente, coches y marcas, están en escorzo y no son nuestras.

## Se ha roto si…

- De cerca un balcón cuelga donde de lejos había una ventana: `opening` no da lo mismo en `glsl.ts` y en `facades.ts`.
- Todos los edificios salen negros: el número de ficha apunta fuera de la textura.

## Para añadir o corregir una ficha

Cambia su línea en `fachadas.jsonl` y ejecuta `facades.py <carpeta de murcia.bin>`: tarda un segundo y no regenera la ciudad.

## Afecta a

`scripts/murcia-city/facades.py`, `src/city/facades.ts`, `FAR_WALL_FRAGMENT` en `src/city/glsl.ts`, `src/city/street.ts`.
