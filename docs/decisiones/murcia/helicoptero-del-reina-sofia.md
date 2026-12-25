# El helicóptero del Reina Sofía

**Estado:** vigente · **Desde:** 25 de diciembre de 2026

## Decisión

1. **Se sube pulsando el Hospital Reina Sofía** o el helicóptero posado en su helipuerto (`Door` en `venues/heliDoor.ts`). Con la mano encima, el rotor empieza a girar y se encienden las luces; en un teléfono lo hace solo cada 11 s. Mismos mínimos de blanco y mismo botón oculto de teclado que las demás puertas.
2. **Se va dentro de la cabina, en el asiento del piloto**: cuadro encendido, montantes, cristal con copos, rotor arriba. Se entra por la puerta mientras el rotor coge vueltas, y nadie despega hasta estar sentado.
3. **Quien no toca nada ve Murcia**: río arriba, la vuelta a la torre de la Catedral, la Gran Vía, el árbol de la Circular, las Torres Fuertes y de vuelta a posarse. La cabeza mira sola a lo que se enseña, y en cuanto alguien mueve la vista es suya.
4. **Se lleva igual que la barca** (`venues/helm.ts`): se arrastra la palanca, se arrastra fuera de ella para mirar, se pulsa un sitio de la ciudad para ir allí, flechas y WASD. Lo único que se añade es subir y bajar: la otra palanca, la barra espaciadora o E, y Q. A los 12 s sin tocar nada retoma el paseo.
5. **Nunca toca nada.** Una rejilla de 12 m con lo más alto de cada cuadro (`Roofs`, sacada de los muros de la propia ciudad y de una lista corta de lo que se levanta a mano) da la altura mínima: 13 m sobre lo más alto que tenga alrededor y nunca menos de 44 m sobre la calle. La máxima es de 235 m. El borde del mapa lo hace girar.
6. **La ciudad de abajo es la misma**, sin una versión aparte. A bordo solo cambia la nieve, que no entra en la cabina.
7. **Con el movimiento reducido no hay vuelo**: cinco vistas quietas con un fundido entre ellas. Con la pantalla tumbada, lo que se enseña queda a la derecha del cuadro de mandos y no detrás (`stand`, en `heliRide.ts`).
8. **Sin texto en pantalla y sin sonido.** Las palancas se mueven y se encienden hasta que alguien coge una.
9. **El vuelo de entrada no pasa de 2,6 s** (`within` en `Gate`, solo lo usa esta puerta): con la regla de los demás sitios tardaba más de tres.
10. **La cruz y el anillo del helipuerto son pintura, no luz**, en `landmarks/reinaSofia.ts`: vistos de cerca eran un recorte blanco.

## Por qué

- Raúl pidió «que si pulsas en el Reina Sofía entras en helicóptero».
- **Volar hacia donde se mira** (un solo gesto para todo) se descartó por lo mismo que en la barca: no se puede ver la Catedral al pasar sin ir hacia ella.
- **Chocar y rebotar** se descartó: rompe el paseo. La altura mínima sube antes de llegar al edificio y apenas se nota.

## Qué es real y qué supuesto

- **Real:** el helipuerto en la azotea del Reina Sofía, su sitio y su altura (los del hospital de la ciudad), y todo lo que se ve abajo.
- **Supuesto:** el helicóptero entero. Es un modelo propio de cuatro palas con la cola carenada, en blanco, rojo y amarillo, sin marca, matrícula ni escudo de ningún servicio. El reparto de la cabina sigue el de los helicópteros sanitarios ligeros, sin copiar ninguno.
- **A propósito irreal:** vuela más despacio y más bajo de lo que volaría, y el rotor se ve girar más lento.

## Se ha roto si…

- Falla `flightPlan.test.ts` (el paseo entero sin rozar un tejado, los bordes y las alturas), `heliCraft.test.ts`, `helm.test.ts` o `heliRide.test.ts`.
- Se levanta a mano un edificio más alto que lo que dicen los muros de la ciudad y no se añade a `TALL`, en `flightPlan.ts`.
- Al salir, la nieve de la ciudad se queda con un hueco donde estaba la cabina: `dress` no ha devuelto su material.

## Sin comprobar

Un teléfono de verdad y un ordenador con Windows.

## Afecta a

`src/city/venues/{helm,heli*,flightPlan,craftShader,plainCraft,skyline}.ts`, `src/city/venues/{doors,visits,venue}.ts`, `src/city/landmarks/reinaSofia.ts`, `src/city/{createCity,afterwards}.ts`, `src/home/useAirControls.ts`
