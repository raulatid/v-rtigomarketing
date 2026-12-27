# Entrar en un edificio no espera a nada

**Estado:** vigente · **Desde:** 24 de diciembre de 2026

## Contexto

Quien pulsaba «Servicios» o las campanas de la Catedral nada más abrir la web llegaba volando a un edificio a medio hacer. Medido en una primera visita, con sombreadores que el equipo no había visto nunca:

- El Romea tenía las puertas planas, sin marquesina ni rejas, y la cámara se quedaba tres segundos delante de ellas.
- La torre subía con 27.000 triángulos de los 214.000 que tiene, y con la piedra de lejos aunque se estuviera a cinco metros.

La causa era el orden: la fachada fina y el interior se pedían los últimos, cuando ya había llegado toda la ciudad.

## Decisión

- **Los cuatro edificios que se visitan se tallan con todo su detalle durante la carga** (`VISITED` en `landmarksWorker.ts`), justo detrás de la versión sencilla de todos y sin que nadie los pida. Cuesta 0,3 s en un hilo aparte. Los demás siguen llegando al final.
- **El Romea y el campanario se preparan cuando la ciudad ya está entera** (`expect()` en `createCity.ts`, cambiado el 25-12-2026). Antes empezaban con tres piezas dentro, y sus 38 sombreadores paraban la imagen 0,8 segundos en la primera mirada de todo el mundo. Con la mano en la ciudad siguen, más despacio (`SLOWER`).
- **Escribir un sombreador no para nada; dibujar con él por primera vez, sí.** Por eso son dos pasos. Se escriben en cuanto se puede y se estrenan cuando menos se nota (`covered()` en `VenueHost`): en el primer tercio de segundo del vuelo, cuando la cámara aún no se ha movido; de uno en uno al posarse (`LANDS`), y de tres en tres en la puerta. El tiempo que la tarjeta se queda al arrancar se recupera volando (`CATCHES_UP` en `visits.ts`).
- **El Romea, además, se estrena en ratos muertos** (`spare()`): pasados 20 segundos y sin dedo ni ratón encima. Son treinta parones de un cuadro. Los del campanario llegan a 170 ms y son solo para quien se acerca.
- **Apoyar la mano un cuarto de segundo en un sitio, o acercarse a menos de 200 metros, lo prepara** (`lean()`), aunque nadie lo haya pulsado. Como mucho se guardan dos a la vez, y uno más para lo que tenga la mano encima (ver «El hueco de más»).
- **Quien se arrepiente a medio vuelo deja lo hecho para la próxima vez.** Antes se tiraba.
- **Nada tapa la imagen, nunca** (26-12-2026). Si en la puerta falta algo, se espera mirando la ciudad.
- **Lo preparado no se nota hasta que alguien va hacia allí** (`approach()` en `Venue`). El campanario vacía entonces su torre y no antes: se hace mucho antes de que nadie suba.
- **El teatro se abre antes de estar entero** (`whole` en `Venue`). Primero la fachada, las puertas y el vestíbulo; la sala y el escenario se terminan mientras se entra. Si no llegan a tiempo, uno se va parando en el vestíbulo delante de las cortinas (`LINGER`), que se abren cuando hay algo detrás. Con el movimiento reducido se espera en la puerta.
- **Mientras alguien entra, la ciudad no recibe piezas nuevas** (`calm()`): la tarjeta es para quien entra.
- **La torre lleva la piedra de cerca en un ordenador** (`hollowStone(shared, near)`). En un teléfono, la corta.
- **Los sombreadores se siguen pidiendo de dos en dos.** Con seis a la vez el Romea estaba dos segundos antes, pero con parones de hasta medio segundo.

## En un teléfono

Raúl, con un iPhone 11 Pro: «al entrar en el teatro, noria o helicóptero hay un parón». Un dedo no se apoya antes de pulsar, así que nada estaba preparado.

- **Al bajar el dedo se empieza a hacer lo que hay debajo** (`air.press()` en `createCity.ts`, llamado desde `useAirControls.ts`). Se construye y se escribe, pero no se estrena nada, porque puede ser el principio de un arrastre.
- **El vuelo es el mismo que en un ordenador**, entero y sin nada delante.
- **Durante el vuelo se estrena una pieza por imagen** (`ALOFT` en `visits.ts`, 26-12-2026), y no solo al salir y al llegar. Una pieza sola cuesta unos 25 o 35 ms y no se nota volando; lo que se notaba era dejarlas todas para la puerta, donde la cámara está quieta y se paraba dos segundos.
- **Con el dedo aún apoyado se estrena también** (`pressed`): la cámara no se mueve y no hay nada que cortar.
- **El mobiliario y la gente de la calle no se cargan al ir al Romea.** La plaza se ve menos de un segundo y se estrenaban en pleno vuelo.

### Lo que se probó y no se repite

El 25-12-2026 se tapó el parón con un círculo de noche que crecía desde el sitio, con nieve de frente y un vuelo más corto. En un ordenador, el final se tapaba con un fundido a negro. Raúl, al día siguiente: «el efecto de entrada de las secciones y cosas es horrible, quita todo el realismo. Antes estaba bien solo que daba un poco de lag». Un parón corto se perdona; perder el sitio de vista, no. **No se tapa con círculos, fundidos, cortinas ni cortes.** Lo que quede de parón se quita repartiendo trabajo o no se quita.

### El hueco de más

El Romea y el campanario ya ocupan los dos sitios guardados, así que apoyar la mano en la noria no adelantaba nada. Ahora hay un hueco prestado (`lend()` en `visits.ts`). Se devuelve a los 20 segundos de que la mano se vaya, o en cuanto pasa a otro sitio, y suelta lo que tuviera en la tarjeta. Un portátil flojo no lo tiene.

### Qué se rompe si se toca

- **Poner algo delante de la imagen al entrar o al salir:** ver arriba.
- **Estrenar más de una pieza por imagen a mitad del vuelo:** vuelve el parón donde más se nota.
- **Estrenar una pieza cuyo programa no se ha pedido o no está escrito:** se escribe en ese momento, de golpe, y son de 150 a 700 ms. Por eso `meet` (en `theatre.ts`) apunta la lista de piezas al pedir los programas y estrena esas mismas, aunque entre medias hayan llegado más.
- **Quitar el caso de `covered()` para cuando ya se está dentro:** lo que falte por estrenar no se estrenaría nunca, y el Romea se quedaría sin sala.

### Las piezas del Romea (26-12-2026)

- **La sala y el vestíbulo se construyen soltando la página** (`await breathe()` entre molduras, palcos y butacas de `theatreHall.ts`). Antes salían en trozos de hasta 80 ms.
- **El escenario va primero y cada parte se estrena en cuanto está escrita**, con la siguiente escribiéndose detrás.
- **El suelo del escenario refleja con los mismos programas que el escenario.** Three escribe otros si cambia el destino del dibujo (el espacio de color y el mapeo de tonos entran en la clave de cada programa). El reflejo se declara como la pantalla (`isXRRenderTarget`) y quien pinta mira `uBelow` para saber si va debajo: la mitad de programas en la escena.
- **En un teléfono, el lienzo no cambia de tamaño con un programa escribiéndose** (`FITS` en `createCity.ts`). La sala se dibuja con más píxeles que la ciudad, y pedir esos píxeles se pone a la cola de la tarjeta: 177 ms de sala quieta. Ahora nadie pide otro programa hasta que se haga (`standAside`), y nunca espera más de 0,4 s.
- `theatre.test.ts` comprueba que el reflejo no estrena ningún programa propio.

Medido en este Mac como teléfono (375×812, primera visita, con el dedo a los 4 segundos de abrir), dos parejas alternas:

| | Antes | Ahora |
|---|---|---|
| Del dedo a la sala entera | 4,9 y 5,3 s | 3,6 y 5,7 s |
| Cámara parada en la puerta | 727 y 1.076 ms | 442 y 445 ms |
| Imagen más larga hasta la sala | 93 y 80 ms | 49 y 79 ms |

La pasada de 5,7 s tuvo programas que tardaron un segundo cada uno en escribirse, con el Mac haciendo otras cosas. Repetido con la puerta nueva, una pareja en cada tamaño: está en el apartado siguiente.

## La puerta del Romea (26-12-2026)

Raúl: «cuando entro al Romea tarda en cargar la textura de la puerta y queda muy cutre». Fotos seguidas de una primera visita, pulsando nada más abrir, en teléfono y en ordenador: durante todo el vuelo las puertas eran pintura lisa, el cristal un marrón sin nada detrás y la reja una mancha negra. La madera, el cristal y el vestíbulo aparecían entre 150 y 200 ms después de que la cámara se parase delante. Y solo en el arco del centro: los otros dos y toda la fachada se quedaban lisos.

No faltaba nada por descargar. El detalle del edificio ya estaba (91.000 triángulos) y el programa de cerca también, desde el primer medio segundo del vuelo. Pero la visita dibujaba sus puertas a partir del primer paso en la puerta, y no antes.

- **El porche es lo primero que se hace de la visita, y se ve en cuanto está** (`theatrePorch.ts`): al principio del vuelo, a cientos de metros. Nadie pide otro programa hasta que está dibujado (`Press.send`). En un ordenador también se estrena en pleno vuelo (`warm(…, true)`): es una pieza por imagen, y es lo que se está mirando.
- **Los tres arcos, y no solo el del centro**, con las mismas piezas que talla el edificio (`through`, `gateLeaf`, `doorLeaf`). Una lámina que no se ve tapa los tres por detrás.
- **Con el programa de la piedra maciza** (`monument`), no con el de la que tiene huecos. En el porche no hay nada calado: la forja está tallada barra a barra y el vestíbulo se pinta en el cristal. La primera versión llevaba el de los huecos en todo, fachada incluida, y desde unos 37 m hasta entrar iba a unas cinco imágenes por segundo en este Mac.
- **La fachada de alrededor sigue como estaba**: en teléfono con el programa corto, y en ordenador con el largo cuando toda la ciudad lo tiene.
- **El porche es de la ciudad y se queda.** Al salir, la puerta es la misma que al entrar, y las rejas acaban de cerrarse.
- **El código del teatro se pide al abrir la ciudad**, detrás de los nombres de los sitios: son 54 KB, y con una red de teléfono se esperarían en el aire (no está medido: aquí el servidor es el propio Mac).

- **El suelo de delante va con el porche** (`theatreSquare.ts`). En teléfono, la mancha blanca que ocupaba el tercio de abajo era la nieve que el programa de la piedra pone sobre la losa del propio edificio, no el suelo de la ciudad. La pone a partir de una hoja de doce puntos por metro, y de cerca es una nube, también con el programa largo. Ahora la losa se ve con sus juntas y la nieve es una pieza tallada encima, con su borde y su grueso, con el mismo programa. Nada bajo el toldo, un paso pisado hasta la puerta y bancos a los lados. La losa lleva la normal tumbada para que el programa no nieve sobre ella, como la arena de la plaza de toros.
- **Por fuera la losa baja hasta meterse bajo el suelo de la ciudad**, y el borde queda bajo la nieve. La luz del porche se apaga antes de llegar, y ahí queda la de la calle.

Medido en este Mac con el motor de Safari, primera visita, una pareja en cada tamaño contra lo publicado:

| | Teléfono, antes | Teléfono, ahora | Ordenador, antes | Ordenador, ahora |
|---|---|---|---|---|
| De soltar el dedo a la sala entera | 5.782 ms | 4.210 ms | 5.989 ms | 5.566 ms |
| Cámara parada en la puerta | 1.762 ms | 451 ms | 1.319 ms | 434 ms |
| Imagen más larga | 66 ms | 55 ms | 320 ms | 164 ms |
| Imágenes por segundo, de 150 a 40 m | 60 | 47 | 61 | 60 |
| Imágenes por segundo, últimos 40 m | 60 | 60 | 60 | 53 |

Lo que baja de 60 en el ordenador es el estreno de los programas del teatro, que ahora llega a tiempo de hacerse en el aire. Se arregló al día siguiente (apartado siguiente). El 47 del teléfono era de una sola pasada: en las cuatro del 27-12 lo mismo va de 58,7 a 60,1. En un iPhone no se ha comprobado.

El coste de una imagen en la puerta, con la cámara fija: 4,8 ms en teléfono y 7,5 en ordenador. Con la fachada entera en el programa largo, 10 y 18,5: por eso se queda con el suyo. La plaza no se nota.

Qué se rompe si se toca: si el porche vuelve a depender de la visita (`city.visible`), la puerta cambia otra vez delante de los ojos. La losa tiene que quedar por encima de la del edificio en toda su extensión, o parpadean una contra otra. Lo comprueban `theatrePorch.test.ts`, `theatreSquare.test.ts`, `landmarks/afar.test.ts` y `visits.test.ts`.

## El vuelo al Romea en un ordenador (27-12-2026)

En un ordenador, los nueve programas del escenario se escribían juntos y se estrenaban juntos al llegar, justo en los últimos 40 metros. Ahora se reparten (`pace.ts`):

- **Se escriben unos pocos y se estrenan esos**, uno por imagen y nunca dos seguidos. Las láminas de los programas de mano entran en la misma cola.
- **Nada nuevo en los últimos 40 m** (`LAST_METRES` en `visits.ts`). Lo que no cabe en el vuelo se deja para la puerta y no frena lo que falta por escribir.
- **El porche pide sus programas antes de tallar la piedra**, con una esquirla, y sube aparte las hojas de los setos (`uLeaves`), que van dentro del programa largo.

**En un teléfono no se hace nada de esto.** Sigue el orden de antes: todos los programas escritos seguidos. Con el reparto, la sala tardaba más (de 3,7 y 3,9 s a 4,3 y 5,3), porque cada estreno retrasa lo que se está escribiendo, y el vuelo ya iba a 60. Lo decide una sola línea: `const evenly = !small` en `theatre.ts`. También cuenta como teléfono un ordenador flojo.

Medido en este Mac con el motor de Safari, dos parejas alternas en cada tamaño contra lo publicado. La primera de cada par es la primera visita tras compilar:

| | Teléfono, antes | Teléfono, ahora | Ordenador, antes | Ordenador, ahora |
|---|---|---|---|---|
| De soltar el dedo a la sala entera | 3.652 y 3.639 ms | 3.790 y 3.671 ms | 5.137 y 5.124 ms | 4.440 y 4.294 ms |
| Cámara parada en la puerta | 402 y 449 ms | 450 y 403 ms | 430 y 369 ms | 419 y 415 ms |
| Imagen más larga | 46 y 40 ms | 47 y 45 ms | 70 y 68 ms | 68 y 70 ms |
| Imágenes por segundo, de 150 a 40 m | 59,8 y 59,4 | 59,7 y 60,2 | 59,9 y 59,8 | 57,3 y 60,2 |
| Imágenes por segundo, últimos 40 m | 60,0 y 58,8 | 60,0 y 60,0 | 53,8 y 54,3 | 60,3 y 59,9 |

**El toldo y los naranjos siguen siendo los del edificio.** Con el programa largo se ven mejor (estrías, volutas de los soportes, hojas), pero en la puerta cuestan 2,5 ms más por imagen en un ordenador y 1 en un teléfono. El tope era de 1,5 y 1.

## Resultado

En una primera visita en este Mac: el Romea está listo a los 8 s de abrir y el campanario a los 10. En las siguientes, los dos a los 5 s o menos. Pulsando al segundo de abrir se entra sin parar.

## Cómo se comprueba

- `visits.test.ts`, `pace.test.ts`, `useAirControls.test.tsx` y `landmarks/fineness.test.ts`.
- A mano, siempre con sombreadores nuevos y pulsando al segundo de abrir. Para ver la espera en el vestíbulo hay que retrasar `raiseHouse()` unos segundos.
- Sin comprobar: un teléfono de verdad y un ordenador con Windows.
