# El mapa es la propia ciudad

**Estado:** vigente · **Desde:** 2026-12-26 · **Sustituye a:** nada

Raúl pidió «Mapa» en la cabecera para que se ubique lo importante: Servicios, Casos de éxito, Blog, Campanas, Noria, Barca, Helicóptero y Cristo de Monteagudo.

## Decisión

1. **No hay plano, panel ni lista.** «Mapa» sube la cámara, sin cortes, hasta un punto desde el que se ven los ocho sitios, y cada uno lleva su nombre. Pulsar un nombre entra, igual que pulsar el sitio.
2. **Se mira hacia el Cristo desde el suroeste**, por encima del río. Hay un rumbo para las ventanas anchas (40° del norte al este; con menos, la luna queda detrás de «Contacto») y otro para las altas (48°). La distancia no es fija: crece hasta que caben los ocho en esa ventana (`overlook`, en `src/city/venues/overview.ts`).
3. **Los nombres son los rótulos de siempre, y en el mapa los ocho van en dorado** (Raúl, 26-12: «en mapa todos los titulos es mejor que esten en dorado»). Misma letra y mismo sombreador (`signs.ts`). Los tres que ya había pasan al tamaño del mapa y a ese dorado (`GOLD`) según sube la cámara, y al bajar recuperan su color. Los focos no cambian. Los otros cinco solo existen mientras dura el mapa; la noria, solo en Navidad.
4. **Un hilo de luz une cada nombre nuevo con su sitio.** Si dos nombres se pisan, el de detrás sube hasta librar al de delante. Los tres de siempre se unen al suyo con sus focos.
5. **En una ventana vertical la lente se abre de 62 a 78 grados**, la del patinete. Con 62 habría que alejarse casi el doble. Lo que manda ahí es el ancho, así que no se puede acercar más: sube más cuanto más alta es la ventana, y los ocho llenan el hueco entre la cabecera y la X.
6. **Se cierra** con la X, con Esc, pulsando «Mapa» otra vez o la marca, y se vuelve a la vista de entrada. También acercándose con la rueda o los dedos: entonces la cámara se queda donde está. En el mapa, pulsar el suelo no hace nada.
7. **`/#mapa` lleva ahí.** Pulsado durante la carga, espera a la ciudad (`useAsked`). Dentro de un sitio, primero se sale y desde la puerta se sigue subiendo.
8. **Sin ciudad no se ofrece.** Tampoco en el blog ni en las landings: `SiteNav` solo lo pinta si le pasan `map`, y no está en `SECTIONS`.

## Por qué

- A Raúl no le gustan los paneles sobre la ciudad, ni nada que tape la imagen al entrar o salir.
- Los cinco nombres llegan con lo tardío (`afterwards.ts`), cada palabra en su turno: la ciudad no abre más tarde.
- Tres nombres por malla como mucho: así el código del sombreador es el mismo y no se compila otro.
- Con el mapa abierto, la mano quieta en un nombre va preparando ese sitio de pieza en pieza, una por imagen: la mano está leyendo, y de cuatro en cuatro la imagen se paraba 266 ms. El teatro, que también se prepara solo cuando nadie toca nada, va en el mapa al mismo paso. Las campanas y la barca no: alguna de sus piezas no cabe en una imagen (`HEAVY`, en `venues/visits.ts`). Lo que falte espera al vuelo, como al entrar desde la cabecera.
- Las dos láminas del Cristo paraban la imagen al abrirlas (70 y 36 ms) y al pasarlas a la tarjeta (88 y 51). Se abren y se cortan en tiras en un hilo aparte (`venues/formWorker.ts`), una lámina detrás de otra, y cada tira va en una imagen y se suelta ahí. Si el navegador no sabe hacerlo aparte, se abren en la página y enteras, como antes.

## Qué se descartó

- **Que la lente de 62 siguiera en el teléfono:** la cámara se iba a unos dos kilómetros.
- **Mirar a un punto del suelo lejano:** al girar con el dedo, la ciudad se iba de la imagen. Se gira alrededor del centro.
- **Cada nombre con su color:** el rojo y el azul de fuera del mapa hacían que los ocho no se leyeran como un grupo.
- **Los nombres en HTML:** otra letra, y siempre por encima de todo.

## Se ha roto si…

- Falta un nombre, dos se pisan o uno sale de la ventana (`overview.test.ts` lo mide en 16 tamaños).
- El Cristo se queda sin nombre: está a más de 5 km y la cámara dibuja hasta 4,2. Que algo esté delante no se decide por su profundidad.
- Fuera del mapa aparece un rótulo que no sea Servicios, Casos o Blog, o uno de ellos no tiene su color.
- Un nombre sale más pálido que otro: los ocho se dibujan a 200 m del ojo para que la bruma les quite lo mismo. Y el velo oscuro de la cabecera (`.home-city::after`) se recoge a la mitad en el mapa: entero, en ordenador le quitaba un quinto de luz al Cristo.
- Desde lo alto, el campo acaba en una raya recta bajo la luna: `horizon.ts` le da el mismo resplandor que el cielo tiene ahí, solo por encima de la altura de entrada.
- Al entrar en un sitio desde el mapa la lente no ha vuelto a 62 antes de llegar a la puerta (`UNFOLDS`, por debajo del vuelo más corto).

## Afecta a

`src/city/venues/overview.ts`, `signs.ts`, `signLetters.ts`, `beacons.ts`, `src/city/createCity.ts`, `orbit.ts`, `horizon.ts`, `src/components/SiteNav.tsx`, `siteHeader.css`, `siteMenu.css`, `src/home/MurciaHome.tsx`, `home.css`, `useAsked.ts`.
