# Entrar en un edificio no espera a nada

**Estado:** vigente · **Desde:** 24 de diciembre de 2026

## Contexto

Quien pulsaba «Servicios» o las campanas de la Catedral nada más abrir la web llegaba volando a un edificio a medio hacer. Medido en una primera visita, con sombreadores que el equipo no había visto nunca:

- El Romea tenía las puertas planas, sin marquesina ni rejas, y la cámara se quedaba tres segundos delante de ellas.
- La torre subía con 27.000 triángulos de los 214.000 que tiene, y con la piedra de lejos aunque se estuviera a cinco metros.

La causa era el orden: la fachada fina y el interior se pedían los últimos, cuando ya había llegado toda la ciudad.

## Decisión

- **Los cuatro edificios que se visitan se tallan con todo su detalle durante la carga** (`VISITED` en `landmarksWorker.ts`), justo detrás de la versión sencilla de todos y sin que nadie los pida. Cuesta 0,3 s en un hilo aparte. Los demás siguen llegando al final.
- **El Romea y el campanario se preparan nada más abrir la ciudad** (`expect()` en `createCity.ts`), con tres piezas dentro y a la vez que el resto. Con la mano en la ciudad siguen, más despacio (`SLOWER`). Antes se paraban del todo, y quien más miraba era quien más esperaba.
- **Lo preparado no se nota hasta que alguien va hacia allí** (`approach()` en `Venue`). El campanario vacía entonces su torre y no antes: se hace mucho antes de que nadie suba.
- **El teatro se abre antes de estar entero** (`whole` en `Venue`). Primero la fachada, las puertas y el vestíbulo; la sala y el escenario se terminan mientras se entra. Si no llegan a tiempo, uno se va parando en el vestíbulo delante de las cortinas (`LINGER`), que se abren cuando hay algo detrás. Con el movimiento reducido se espera en la puerta.
- **Mientras alguien entra, la ciudad no recibe piezas nuevas** (`calm()`): la tarjeta es para quien entra.
- **La torre lleva la piedra de cerca en un ordenador** (`hollowStone(shared, near)`). En un teléfono, la corta.
- **Los sombreadores se siguen pidiendo de dos en dos.** Con seis a la vez el Romea estaba dos segundos antes, pero con parones de hasta medio segundo.

## Resultado

En una primera visita en este Mac: el Romea está listo a los 8 s de abrir y el campanario a los 10. En las siguientes, los dos a los 5 s o menos. Pulsando al segundo de abrir se entra sin parar.

## Cómo se comprueba

- `visits.test.ts` y `landmarks/fineness.test.ts`.
- A mano, siempre con sombreadores nuevos y pulsando al segundo de abrir. Para ver la espera en el vestíbulo hay que retrasar `raiseHouse()` unos segundos.
- Sin comprobar: un teléfono de verdad y un ordenador con Windows.
