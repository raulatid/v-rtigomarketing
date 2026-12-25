# La ciudad fluye en cualquier equipo, y nada se compila de golpe

**Estado:** vigente · **Desde:** 23 de diciembre de 2026

## Contexto

Quien recibía la portada la veía a tirones. Medido con el motor de Safari y sombreadores que el equipo no había visto nunca, había tres causas:

- Se mandaba a dibujar toda la ciudad en cada imagen: de un 78 a un 90 % de los triángulos caían fuera de la pantalla en un móvil, y de un 50 a un 78 % en un ordenador.
- Al entrar en el Romea se pedían 33 sombreadores a la vez y la tarjeta se quedaba dos veces casi un segundo sin dibujar nada.
- Al salir de un edificio, un envío pendiente de una pieza ya retirada hacía fallar la imagen siguiente.

## Decisión

- **Solo se dibujan los trozos que se ven.** Los triángulos de cada losa y de cada monumento van ordenados por bloques (`src/city/blocks.ts`), de 80 metros en la ciudad y 40 en los monumentos. `onlySeen()` (`src/city/seen.ts`) dibuja los que caen en pantalla y junta los que están cerca. El primero sale por `drawRange` y los demás con llamadas directas a la tarjeta.
- **Tres niveles de equipo según el nombre de la tarjeta** (`src/city/strength.ts`): `full`, `light` y ninguno. `light` es la ciudad de los móviles: también la llevan los ordenadores con gráficos integrados. Sin tarjeta de verdad se enseña la imagen y las listas (`NoCard`).
- **Los píxeles empiezan en un punto medio y se corrigen** (`src/city/quality.ts`): antes de subir el telón solo si la medida es clara, por encima de 14 ms o por debajo de 8, porque la tarjeta aún está ocupada; después, contando imágenes tardías. Mientras algo se está montando no se cuentan. Si con los mínimos no basta, `spared` quita nieve, coches y reflejos.
- **Ir siempre a 45 por segundo también es ir mal** (24-12-2026). Safari no espera al turno de la pantalla: entrega las imágenes al paso de la tarjeta, todas igual de lentas, así que ninguna llega tarde respecto a las demás. El regulador lo tomaba por una pantalla lenta y encima subía los píxeles. Ahora, si el paso habitual supera en un 10 % el de la pantalla, baja; y solo sube si le sobra tiempo. Una pantalla de 50 Hz de verdad se prueba una sola vez y se deja en paz.
- **Lo que se quita está siempre a prueba, y vuelve** (25-12-2026). Tras dos minutos con otro programa cargando la tarjeta, el regulador se quedaba con pocos píxeles: para subir pedía hasta 48 segundos sin una sola imagen tardía, y la ciudad se veía pixelada el resto de la visita. Reproducido en Node, no se recuperaba en 115 de cada 120 casos; ahora vuelve en todos, el 90 % en menos de dos minutos. Un mal rato se vuelve a intentar cada cuarto de minuto.
- **Antes se quita nieve y gente que nitidez** (25-12-2026). Hay un suelo (`soft`, cuarto número de `PIXELS`) por debajo del cual se nota: hasta ahí bajan los píxeles, luego se aligera la ciudad, y solo quien aun así va por debajo de 42 imágenes por segundo se queda con una imagen blanda. Cuesta algo más de imágenes tardías en un equipo justo de fuerzas (de 0,5 a 2 % en calma, simulado).
- **El tamaño se cambia antes de dibujar, nunca después** (25-12-2026): cambiar el de un lienzo lo borra, y hacerlo con la imagen ya hecha enseña un cuadro en negro.
- **Dentro de un edificio la nitidez lleva su propia cuenta** (`INDOORS` en `createCity.ts`): una sala cuesta mucho menos que la ciudad y tiene letra pequeña. Antes el escenario del Romea heredaba los píxeles que la calle había obligado a quitar, y en un teléfono justo de fuerzas el móvil gigante de GEO se leía pixelado (24-12-2026). Su respuesta de ChatGPT es la captura del 22-12 vuelta a componer, palabra por palabra, al doble de tamaño.
- **La noria también lleva la suya** (`ABOARD`): es la ciudad entera a través de un cristal que llena la pantalla. Con la cuenta de la ciudad, al bajar de la cabina esta se quedaba borrosa un buen rato.
- **Los sombreadores se escriben de dos en dos** (`src/city/shaders.ts`) desde que la ciudad está abierta. Con alguien ya en la puerta de un edificio, todos los que hagan falta: ahí no hay movimiento que cortar.
- **El Romea y el campanario se montan antes de que nadie los pida** (`city.expect()`). Cuándo y en qué orden: [Entrar sin esperar](entrar-sin-esperar.md). Pulsar es entonces nada más que el vuelo. Queda oculto hasta el primer paso dentro y se usa una vez: tras salir, la siguiente visita lo vuelve a montar.
- **Nada entra en la ciudad mientras una mano la gira** (`calm()`): las piezas que llegan tras abrir esperan a que suelte, y como mucho segundo y medio cada una. Los rótulos de los tres edificios no esperan. Los sombreadores largos de cerca (`sharpen()`), que son la parada más larga, van uno a uno y solo con la ciudad quieta.
- **Las piezas grandes se construyen por turnos** (`src/city/turns.ts`, 24-12-2026). El reparto anterior partía los sombreadores y los envíos, pero no la construcción: los coches tardaban 115 ms seguidos, El Corte Inglés 150 y las carreteras 125, y en esos ratos no se dibujaba nada. Ahora cada una es un generador que cede el paso y trabaja unos 4 ms por imagen.
- **Lo que ya tiene la tarjeta no se guarda dos veces** (`handOver` y `handOverPicture` en `shape.ts`): ni la geometría ni las imágenes que nadie vuelve a leer. Con poca memoria el sistema la saca al disco, y volver a por ella para el dibujo.
- **Un lienzo que ya se ha usado se vacía** (`wipe` en `shape.ts`): quitar la referencia no basta, porque el navegador lo suelta cuando le parece y puede ser nunca. Había trece vivos con la ciudad entera, unos 95 MB. Quien pinte uno para una textura que no cambia, `handOverPicture`; quien lo use solo de paso, `wipe`. No vale para lo que se guarda de una ciudad a la siguiente (`sharedSheet` en `office.ts`): al volver tras perder el dibujo no quedaría nada que subir.
- **En un teléfono la ciudad son pocas mallas, y de cada una solo lo que se ve** (25-12-2026). Allí los muros, los tejados y el suelo llevan siempre el mismo material, así que hay una malla de cada para toda la ciudad en vez de una por losa, y todos los monumentos lejanos van en otra (`landmarks/joined.ts`). Los trozos visibles de una malla se piden en una sola orden donde el navegador sabe (`WEBGL_multi_draw`, en `seen.ts`). La vista de entrada baja de unas 225 órdenes a la mitad.
- **De lejos se talla menos piedra** (`FAINT` en `landmarks/mason.ts`): lo que a 260 metros no llega a punto y medio de pantalla no se talla en la versión lejana del teléfono, y el monumento con todo su detalle ocupa su sitio al acercarse (`landmarks/afar.ts`). Los niveles de detalle de cerca no se tocan: se probó a acortarlos y a 125 metros faltaban los óculos de la plaza de toros.
- **Los muros que dan la espalda solo se descartan a más de 440 metros.** Más cerca se ve el interior de los petos de las azoteas, y sin él aparecen huecos de uno o dos puntos.
- **Las luces de Navidad van en trozos de 128 metros en el teléfono** (`festival.ts`), y no de 512: su pantalla es tan estrecha que de 36.000 triángulos pedidos solo 5.500 caían dentro. Se probó a juntar las bombillas lejanas en trazos y las campanas se volvían garabatos.
- **El equipamiento de las azoteas no se recorta en el teléfono.** Se construye la primera vez que alguien se acerca; con menos alcance, ese trabajo pasaba de la carga al vuelo.
- **Si la tarjeta suelta el dibujo, la ciudad vuelve sola** (`src/home/again.ts`, 25-12-2026). A un teléfono con poca memoria le pasa cualquier día. Se ve la Murcia pintada, el menú abre las hojas de siempre, lo que quedaba de la ciudad se suelta en ese momento y a los tres segundos hay otra. Si la ciudad aguantó 30 segundos, los intentos empiezan de cero: antes se gastaban para toda la visita, el segundo corte tardaba 20 segundos y al cuarto la página ya no lo intentaba. Con la página escondida no se construye nada hasta que alguien la mira.
- **Un ensayo que falla no cuesta una imagen** (`arrivals.ts`): se avisa en la consola y se sigue con el resto.

## Cómo se comprueba

- `seen.test.ts`, `strength.test.ts`, `quality.test.ts`, `shaders.test.ts`, `arrivals.test.ts`, `turns.test.ts` y `again.test.ts` (en `src/home`).
- El corte se provoca en la consola: `document.querySelector('.home-city__canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()`.
- A mano, siempre con sombreadores nuevos: en un segundo intento el navegador ya los tiene y todo parece ir bien.

## Consecuencias

- Una pieza nueva con muchos triángulos tiene que pasar por `intoBlocks()` y `onlySeen()`.
- Una pieza que tarde más de unos 5 ms en construirse se escribe como generador (`function*` que devuelve `Turns<Extra>`), con un `yield` donde pueda dejarse a medias.
- Fuera de la carga no se usa `renderer.compileAsync()`: se usa `writeShaders()`.
- Un edificio que se abre espera con `host.rest()`, no con su propio `requestAnimationFrame`, o trabajaría mientras alguien gira la ciudad.
- Si vuelve el patinete, hay que poner `street.wanted` al montar para que los muros usen su sombreador largo.
- **La ciudad se suelta si nadie la mira (25-12-2026).** Una pestaña escondida seguía ocupando cerca de 1 GB, y con dos o tres abiertas un equipo de 8 GB va a tirones, también en la pestaña de delante. A los cinco minutos de estar escondida se quita el lienzo y se desmonta la ciudad (`src/home/rest.ts`); al volver se ve la ciudad pintada y se monta otra vez por el mismo camino que tras un corte de la tarjeta. Menos de cinco minutos no cuenta: es quien ha ido a contestar un mensaje.
- **Nada que se suba a la tarjeta se guarda a nivel de módulo sin soltarlo al desmontar.** El motor cuelga de cada textura un aviso por cada tarjeta en la que ha estado, y por ahí se quedaba viva la ciudad anterior entera: unos 330 MB más cada vez que se volvía a montar. La lámina de la oficina y del joven se suelta con sus materiales (`dropSheet`), y al desmontar se devuelve la tarjeta en el acto (`forceContextLoss`), sin esperar a que el navegador limpie.
