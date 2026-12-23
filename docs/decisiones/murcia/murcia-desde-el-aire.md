# Murcia se gira con la mano desde el aire

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

Desde el primer fotograma, la vista de lejos es una órbita alrededor de un punto de la ciudad y se maneja con el puntero: arrastrar gira e inclina, la rueda y el pellizco acercan, el botón derecho (o dos dedos) desplaza y una pulsación vuela hasta ese sitio (`orbit.ts`, `useAirControls.ts`).

- **La cámara nunca está quieta y nunca pelea con la mano.** Gira sola muy despacio; en cuanto alguien toca, se para, y vuelve a derivar a los cinco segundos.
- **Hay topes.** Entre 95 y 760 metros, sin bajar de 46: por debajo se verían tejados cortados y por encima el final del mapa.
- **La ciudad acaba en su horizonte de verdad** (`horizon.ts`): la huerta con las luces de sus pedanías, Monteagudo con el castillo y el Cristo, y las sierras, cada una en su rumbo, a su distancia y con su altura vistas desde la catedral. Se dibujan más cerca y más pequeñas de lo que son, para que la cámara llegue a ellas.
- **La calle se construye cuando se pide.** La gente y el mobiliario no se descargan hasta bajar a la plaza del teatro (`dress()` en `createCity.ts`); el patinete, además, sólo si está encendido (`prepare()`).

## Por qué

Lo pidió Raúl: «no me deja interactuar pulsando en la pantalla y girando para ver Murcia desde arriba». La calle aparte porque desde el aire no se ve y cuesta la mitad de la carga.

## Qué se descartó

- `OrbitControls` de three: no deriva sola, no conoce los topes de la ciudad y no distingue una pulsación en un edificio.
- Sierras y pedanías como geometría a su tamaño: obligan a una cámara de treinta kilómetros de alcance, y la profundidad se rompe cerca.

## Se ha roto si…

- Al soltar, la cámara salta en vez de frenar.
- Detrás de los últimos edificios se ve un borde recto en lugar de la huerta.
- En el primer plano, Monteagudo no queda solo en el horizonte, a la izquierda de la torre de la Catedral, o el Cristo no se distingue. Está en su sitio real y es 2,2 veces mayor que el de verdad (`SCALE` en `monteagudo.ts`): a su tamaño serían dos píxeles.
- Al cargar la portada se descarga `rider`, `crowds` o `furniture`.

## Afecta a

`src/city/{orbit,horizon,createCity}.ts`, `src/home/useAirControls.ts`.
