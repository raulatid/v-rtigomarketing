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
- **El mobiliario y la gente de la calle no se cargan al ir al Romea.** La plaza se ve menos de un segundo y se estrenaban en pleno vuelo.

### Lo que se probó y no se repite

El 25-12-2026 se tapó el parón con un círculo de noche que crecía desde el sitio, con nieve de frente y un vuelo más corto. En un ordenador, el final se tapaba con un fundido a negro. Raúl, al día siguiente: «el efecto de entrada de las secciones y cosas es horrible, quita todo el realismo. Antes estaba bien solo que daba un poco de lag». Un parón corto se perdona; perder el sitio de vista, no. **No se tapa con círculos, fundidos, cortinas ni cortes.** Lo que quede de parón se quita repartiendo trabajo o no se quita.

### El hueco de más

El Romea y el campanario ya ocupan los dos sitios guardados, así que apoyar la mano en la noria no adelantaba nada. Ahora hay un hueco prestado (`lend()` en `visits.ts`). Se devuelve a los 20 segundos de que la mano se vaya, o en cuanto pasa a otro sitio, y suelta lo que tuviera en la tarjeta. Un portátil flojo no lo tiene.

### Qué se rompe si se toca

- **Poner algo delante de la imagen al entrar o al salir:** ver arriba.
- **Estrenar muchas piezas a mitad del vuelo:** vuelve el parón donde más se nota.
- **Quitar el caso de `covered()` para cuando ya se está dentro:** lo que falte por estrenar no se estrenaría nunca, y el Romea se quedaría sin sala.

## Resultado

En una primera visita en este Mac: el Romea está listo a los 8 s de abrir y el campanario a los 10. En las siguientes, los dos a los 5 s o menos. Pulsando al segundo de abrir se entra sin parar.

## Cómo se comprueba

- `visits.test.ts`, `useAirControls.test.tsx` y `landmarks/fineness.test.ts`.
- A mano, siempre con sombreadores nuevos y pulsando al segundo de abrir. Para ver la espera en el vestíbulo hay que retrasar `raiseHouse()` unos segundos.
- Sin comprobar: un teléfono de verdad y un ordenador con Windows.
