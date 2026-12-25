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
- **Escribir un sombreador no para nada; dibujar con él por primera vez, sí.** Por eso son dos pasos. Se escriben en cuanto se puede y se estrenan solo cuando nadie lo nota (`covered()` en `VenueHost`): en el primer tercio de segundo del vuelo, cuando la cámara aún no se ha movido, o en la puerta. Nunca por el camino. El tiempo que la tarjeta se queda al arrancar se recupera volando (`CATCHES_UP` en `visits.ts`).
- **El Romea, además, se estrena en ratos muertos** (`spare()`): pasados 20 segundos y sin dedo ni ratón encima. Son treinta parones de un cuadro. Los del campanario llegan a 170 ms y son solo para quien se acerca.
- **Apoyar la mano un cuarto de segundo en un sitio, o acercarse a menos de 200 metros, lo prepara** (`lean()`), aunque nadie lo haya pulsado. Como mucho se guardan dos a la vez, y uno más para lo que tenga la mano encima (ver «El hueco de más»).
- **Quien se arrepiente a medio vuelo deja lo hecho para la próxima vez.** Antes se tiraba.
- **Si en la puerta falta algo, hay un fundido a negro** (`data-waiting` en el lienzo y `home.css`), que lo pinta la página y no se para aunque la tarjeta esté ocupada. Espera 160 ms antes de empezar: quien casi no espera no lo ve.
- **Lo preparado no se nota hasta que alguien va hacia allí** (`approach()` en `Venue`). El campanario vacía entonces su torre y no antes: se hace mucho antes de que nadie suba.
- **El teatro se abre antes de estar entero** (`whole` en `Venue`). Primero la fachada, las puertas y el vestíbulo; la sala y el escenario se terminan mientras se entra. Si no llegan a tiempo, uno se va parando en el vestíbulo delante de las cortinas (`LINGER`), que se abren cuando hay algo detrás. Con el movimiento reducido se espera en la puerta.
- **Mientras alguien entra, la ciudad no recibe piezas nuevas** (`calm()`): la tarjeta es para quien entra.
- **La torre lleva la piedra de cerca en un ordenador** (`hollowStone(shared, near)`). En un teléfono, la corta.
- **Los sombreadores se siguen pidiendo de dos en dos.** Con seis a la vez el Romea estaba dos segundos antes, pero con parones de hasta medio segundo.

## En un teléfono (25-12-2026)

Raúl, con un iPhone 11 Pro: «al entrar en el teatro, noria o helicóptero hay un parón». Un dedo no se apoya antes de pulsar, así que nada estaba preparado, y los estrenos caían en pleno vuelo o a la vista en la puerta. No se pueden quitar todos. Se pueden esconder.

- **Al bajar el dedo se empieza a hacer lo que hay debajo** (`air.press()` en `createCity.ts`, llamado desde `useAirControls.ts`). Se construye y se escribe, pero no se estrena nada, porque puede ser el principio de un arrastre.
- **El vuelo es de verdad, corto y no estrena nada:** de 1,2 a 1,8 segundos según la distancia. Llega sin frenar del todo, porque va a cruzar una puerta. No se salta a la puerta: a Raúl la llegada de golpe al Cristo le pareció horrible.
- **El final lo tapa una puerta que crece** (`crossing.ts` y `.home-crossing` en `home.css`). Es un círculo de noche que sale del sitio y llena la imagen en 0,34 segundos, mientras el lienzo sigue acercándose. Solo aparece si al sitio le falta algo. Detrás se estrena todo seguido y se cambia el tamaño del lienzo.
- **Nunca hay una imagen quieta.** Mientras está tapado viene nieve de frente. Todo es `transform` y `opacity`, que Safari mueve aunque el hilo y la tarjeta estén ocupados.
- **Se abre cuando el sitio está entero y ya se ha dibujado dos veces.** Si se podía ver antes, espera al resto 0,9 segundos como mucho (`HOLDS`), y lo que quede va de pieza en pieza. El tiempo del sitio no corre mientras está tapado: su recibimiento se ve completo.
- **El mobiliario y la gente de la calle no se cargan al ir al Romea.** La plaza se ve menos de un segundo y se estrenaban en pleno vuelo.
- **Con el movimiento reducido** solo hay un fundido.
- **Una puerta con `drift`, como la del Cristo, no lleva círculo:** tiene su propio viaje.

En un ordenador el vuelo y la puerta siguen como estaban.

### El hueco de más

El Romea y el campanario ya ocupan los dos sitios guardados, así que apoyar la mano en la noria no adelantaba nada. Ahora hay un hueco prestado (`lend()` en `visits.ts`). Se devuelve a los 20 segundos de que la mano se vaya, o en cuanto pasa a otro sitio, y suelta lo que tuviera en la tarjeta. Un portátil flojo no lo tiene.

### Qué se rompe si se toca

- **Animar otra cosa que `transform` y `opacity`** en `.home-crossing`: se para justo cuando tiene que tapar.
- **Cambiar 0,34 o 0,36 segundos en un solo sitio.** Están en `crossing.ts` y en `home.css`. Si la hoja de estilos va más lenta, los estrenos empiezan a la vista.
- **Estrenar algo durante el vuelo**, o dejar que `covered()` responda antes de `shut`: vuelve el parón.
- **Quitar el caso de `covered()` para cuando ya se está dentro:** lo que falte por estrenar no se estrenaría nunca, y el Romea se quedaría sin sala.
- **Dibujar el círculo a su tamaño final** en vez de pequeño y estirado: serían unos 150 MB de memoria en un teléfono.

## Resultado

En una primera visita en este Mac: el Romea está listo a los 8 s de abrir y el campanario a los 10. En las siguientes, los dos a los 5 s o menos. Pulsando al segundo de abrir se entra sin parar.

## Cómo se comprueba

- `visits.test.ts`, `crossing.test.ts`, `useAirControls.test.tsx` y `landmarks/fineness.test.ts`.
- A mano, siempre con sombreadores nuevos y pulsando al segundo de abrir. Para ver la espera en el vestíbulo hay que retrasar `raiseHouse()` unos segundos.
- Sin comprobar: un teléfono de verdad y un ordenador con Windows.
