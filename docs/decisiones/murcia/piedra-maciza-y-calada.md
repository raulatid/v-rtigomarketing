# Lo macizo no lleva ni un `discard`

**Estado:** vigente · **Desde:** 23 de diciembre de 2026

## Decisión

Los monumentos se dibujan en dos mallas que comparten vértices:

- **La piedra** (`materials.monument`): sin `discard`, sin `alphaToCoverage` y sin mezcla.
- **Lo calado** (`materials.lace`): rejas, balaustres y setos, que sí dejan ver lo que hay detrás.

`apart()`, en `src/city/landmarks/cut.ts`, los separa por la clase de cada cara, en el worker que los talla. Cada material tiene además una versión corta (`monumentFar`, `laceFar`, con `#ifdef DISTANT`) que entra cuando un píxel abarca más de 7,5 cm de piedra.

Calles y tejados van por una sola cara: nadie los ve desde abajo.

## Por qué

La gráfica de un Mac o de un móvil descarta lo que queda tapado antes de calcular su color. En cuanto un material puede agujerearse, deja de hacerlo y calcula también lo que no se ve. Con las rejas y la piedra en el mismo material, los monumentos costaban 10 ms del plano de entrada; separados, 3,5.

| Plano de entrada a 2400x1416, Apple M1 | ms de gráfica |
| --- | --- |
| Antes | 21 |
| Piedra y rejas por separado | 14 |
| Molduras medianas solo a menos de 270 m, y calles y tejados por una cara | 12,4 |

Acortar el sombreador, por sí solo, no ahorró nada.

## Consecuencias

- Una cara nueva que se agujeree tiene que figurar en la condición de `apart()`; si no, saldrá maciza.
- Lo que se tiene que reconocer desde el plano de entrada va en el nivel lejano de `Mason`.
- Para medir hay que alternar con y sin el cambio y comparar los mínimos: la gráfica se comparte con todo lo que haya abierto.
