# El campanario de la Catedral se visita y se toca

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

1. **Se entra pulsando el cuerpo de campanas de la torre** (`venues/belfryDoor.ts`). No es una sección: ni menú, ni rótulo, ni focos. Lo que invita es una luz de farol encendida en los vanos y, cada 8,5 s, un empujón a las campanas grandes con un resplandor que sube y se apaga; con ratón responde además al pasar por encima. El blanco mide al menos 50 px con el dedo, y arrastrar la ciudad empezando en la torre no entra. Hay un botón oculto para teclado y lector de pantalla.
2. **Dentro se es una persona**: ojos a 1,65 m, se mira arrastrando o con las flechas y se anda pulsando otra campana (`venues/belfry.ts`). La cámara entra y sale por el vano central de la cara que se estaba viendo.
3. **Arrastrar el bronce es mirar; se tira del badajo y de la soga.** En un móvil la campana llena la pantalla: si se pudiera coger entera, no habría de dónde agarrarse para mirar alrededor. Pulsarla sí la hace sonar, y la barra espaciadora también.
4. **Las campanas son las veinte de verdad**, cada una en su vano, con su tamaño y su forma de tocarse: las fijas, tirando del badajo; las demás, volteando. El movimiento es el de un péndulo doble (`venues/belfrySwing.ts`), y la fuerza del golpe decide el volumen y el brillo del sonido.
5. **El sonido se calcula, no se descarga** (`venues/belfryVoice.ts`): los cinco parciales medidos en cada campana real, más los agudos del golpe, un eco de piedra y viento flojo. Sale por la salida de sonido de la web, que se abre con el primer toque; el botón de sonido solo está dentro. Se prepara a ratos al llegar, para que el primer toque no espere.
6. **Lo que se ve por los vanos es la ciudad**, no un fondo. Mientras se está dentro, la Catedral lleva su mismo sombreador con el hueco de la sala recortado, y la nevada de la ciudad no cae bajo techo (`venues/belfryShell.ts`). Al salir se devuelve todo y no queda nada en memoria.
7. **Todo es dos mallas, piedra y bronce, sin luces de three.js.** En un punto de la piedra solo se calcula el farol de su rincón; los otros tres vienen de los vértices. La sala se dibuja antes que la ciudad, para no pintar lo que tapa, pero después de la sierra y de Monteagudo, cuyos sellos borran lo que tengan delante.

## Por qué

- Raúl pidió «que si haces click en la campana entras al campanario como una persona y tocas el campanario mega realista».
- El suelo está a 58,8 m y no a 54,7: a 54,7 queda la terraza de los conjuratorios, y en las fotos el vano central llega al suelo con su reja.

## Qué es real y qué supuesto

- **Real:** qué campanas hay, dónde, sus años, medidas y tonos; los yugos de madera con herrajes; la caja del caracol en el centro, la bóveda de nervios, las conchas de los rincones, los tirantes, los balconcillos y los grafitos de los muros, con los años 1629 y 1714.
- **Supuesto:** la quinta de las campanas en las que no consta (María Madre de Dios, San Leandro, la Mora, Santa Bárbara la menor y Santa Cruz), calculada a partir de las demás; faroles en vez de la luz eléctrica real; ni motores ni cables; San Pedro, algo metida hacia dentro porque no cabe en su ventana; la misma leyenda en las campanas de las que no se conoce la suya; el dibujo de los demás grafitos, que no dicen nada.

## Fuentes

- Inventario de campanas de la Catedral de Murcia, Campaners de la Catedral de València, ficha 299: <https://www.campaners.com/php/campanar.php?numer=299>. Se han usado las medidas y las frecuencias como dato, redondeadas; ni textos ni fotos.
- Antonio de los Reyes, *Murgetana* 36: <https://www.regmurcia.com/docs/murgetana/N036/N036_005.pdf>.

## Se ha roto si…

- Falla `src/city/venues/belfry.test.ts`. Avisa también si alguien cambia en `glsl.ts` los sitios por donde se recortan la piedra y la nieve.
- Desde dentro se ven trozos de piedra blanca o campanas verdosas de la torre de fuera, o se ve la ciudad a través de los muros.
- **Dos pintadas que sí se leen**, a petición de Raúl (24-12-2026, `venues/belfryHand.ts`): «Above the Noise», a navaja, en la escalera de caracol, a la espalda de quien está en la campana de la plaza; y «Jesús estuvo en Piscis», a lápiz y pequeña, en la pilastra a la derecha de esa campana. Están dibujadas trazo a trazo, sin tipografía, para que ninguna letra salga dos veces igual y se vean lo mismo en todos los equipos. Van en el canal azul de la mitad de arriba de la lámina de marcas, que estaba libre: ni una textura ni una descarga más. Para cambiarlas o quitarlas, `HANDS`.

## Afecta a

`src/city/venues/belfry*.ts`, `src/city/venues/venue.ts`, `src/city/venues/visits.ts`, `src/city/createCity.ts`, `src/city/afterwards.ts`, `src/app/audio/audioOutput.ts`, `src/home/MurciaHome.tsx`, `src/home/useAirControls.ts`, `src/home/home.css`
