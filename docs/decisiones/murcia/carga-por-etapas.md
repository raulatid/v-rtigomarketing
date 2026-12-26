# La ciudad se abre con lo que se ve, y el resto llega detrás

**Estado:** vigente · **Desde:** 23 de diciembre de 2026

## Decisión

`createCity()` monta solo lo que sale en el primer plano. Lo demás lo trae `city.finish()`, que arranca solo cuando la ciudad empieza a moverse (`run(true)`):

| Al abrir | Detrás |
| --- | --- |
| Cielo, horizonte del norte, nieve | Sierra del sur, luna y aviones, focos y rótulos |
| Losas, río, árboles de lejos, Navidad | Calzadas pintadas, coches, tranvía, plazas, noria, luces del río |
| Monumentos en su versión sencilla | Los mismos, tallados con todo su detalle |
| Un sombreador por material, el corto | Los largos, para verlo de cerca. En un móvil, nunca |

- **Cada pieza de detrás se construye en un rato libre, se compilan aparte sus sombreadores y entra entre dos imágenes** (`src/city/arrivals.ts`). Antes de enseñarla se dibuja una vez en una esquina de 8 píxeles que la imagen siguiente tapa: así el primer giro no se para a subirla.
- **Su código tampoco viaja al principio.** Va en `src/city/afterwards.ts`, un fichero que solo `createCity.ts` pide y siempre con `import()`: lo que hay que bajar para ver Murcia pasó de 710 a 413 KB. Si tarda, el telón no lo espera.
- **Los sombreadores llegan sin comentarios ni sangrías** (`scripts/inlineShaders.ts`, al compilar). En el código fuente se quedan.
- **Los sombreadores se piden al principio**, con mallas vacías del mismo material (`announce()`), mientras se descargan los datos.
- **Los monumentos se tallan dos veces** en `landmarksWorker.ts`: primero `Mason(0)`, todo lo que se distingue de lejos, y después con detalle, uno a uno. Los que se visitan, los primeros y durante la carga ([Entrar sin esperar](entrar-sin-esperar.md)). `refine()` cambia la geometría dentro de la misma malla: quien la tenga cogida por su nombre la sigue teniendo.
- **`Mason` ordena los triángulos en cuatro finuras** (`upTo`) y `trimTo()` dibuja hasta donde llega un píxel.
- **Los datos viajan por columnas** (`scripts/murcia-city/columns.py` y `src/city/columns.ts`): los mismos bytes, puestos juntos los que se parecen y restados del anterior. De 4,1 MB a 2,3 sin perder nada.
- **Una sola foto aérea, la de 1.536 píxeles** (24-12-2026). Los ordenadores bajaban otra del doble de lado: 0,8 MB más de los 5,4 que hacen falta para abrir, y unos 38 MB más en la tarjeta. Comparadas en once sitios, desde la entrada y a 40 metros de los tejados, con nieve y sin ella, no se distinguen.
- **La piedra del río también se talla aparte** (24-12-2026, `landmarks/river.ts`): muros, puentes y bordillos se hacían en la página mientras se abría, unos 100 ms en un Mac y varias veces más en un teléfono, y obligaban a llevar en el trozo principal todo el taller de tallar. Ahora llegan hechos con los monumentos de `landmarksWorker.ts`, y el trozo principal pesa 43 KB menos. **Nada que se dibuje al abrir debe importar `mason.ts`, `riverside.ts` ni `twinTowers.ts`**: para sus planos están `ring.ts`, `riverPlan.ts` y `towersPlan.ts`.
- **Lo que pesa lleva su sello** (`?v=` con los bytes del fichero, en `format.ts`) y se guarda para siempre en el navegador. `pack.test.ts` comprueba que el sello es el del fichero que hay.
- **Si se publica una versión con la web abierta, los trozos de la anterior desaparecen** y lo siguiente que se abra da 404. `src/home/newVersion.ts` recarga la página una sola vez por versión y vuelve al mismo edificio o artículo. Solo si alguien lo está esperando: lo que la ciudad pide por su cuenta para más tarde (gente, mobiliario) no recarga nada, y tampoco se recarga con algo escrito en la carta ni sin red. `Kept.tsx` rodea lo que llega tarde (blog, carta y textos legales) para que, si falta, siga la ciudad y no quede la pantalla en negro. Solo está en la portada de Murcia.

### El móvil

Un lado de pantalla de menos de 700 píxeles CSS (`TELEPHONE`) es un teléfono:

- `createMaterials(shared, true)`: un solo sombreador de muro, sin toldos, manchas ni gente en las ventanas.
- Texturas a la mitad (`surfaces-small.webp`) y mapa de luz de 1024.
- El detalle de los monumentos entra a la mitad de distancia, y lo pintado en las calzadas, a menos de 230 m.
- Entre 0,42 y 1,3 millones de píxeles, según lo que aguante.

`quality.ts` decide los píxeles mirando cuánto tarda cada imagen. Si con el mínimo va igual de lento, la culpa no es de los píxeles y los devuelve: un teléfono en ahorro de batería va a 30 imágenes por segundo, cueste lo que cueste cada una.

`?medir` en la dirección enseña en una esquina las imágenes por segundo, lo que tardó en abrir y con cuántos píxeles dibuja (`src/home/gauge.ts`). No manda nada a ningún sitio.

## Por qué

El cliente lo probó en su móvil: «tarda muchísimo en cargar» y «va muy muy lento». Casi todo el tiempo se iba en compilar 66 sombreadores (8 segundos en un M1, y no se notaba al trabajar porque el navegador los guarda) y en construir cosas que en el primer plano no se ven.

| Primera visita, sin nada guardado, Apple M1 | Antes | Ahora |
| --- | --- | --- |
| Móvil (375x812 @2) | 9 a 11 s | 2,2 s, y todo a los 3,9 |
| Ordenador (1440x850 @2) | más de 11 s | 2,5 a 3,2 s, y todo a los 5 |
| Sombreadores al abrir | 66 | 20 |
| Triángulos del primer plano en móvil | 690.000 | 470.000, y 540.000 al final |

## Qué se descartó

- Bajar la calidad en general: el realismo es lo que se pidió. Se quita lo que no llega a un píxel.
- Esperar a que esté todo: nadie echa de menos en el primer segundo lo que tiene a la espalda.

## Se ha roto si…

- La compilación dice que `city` pasa de su límite: algo que llega después se ha importado desde `createCity.ts` en vez de desde `afterwards.ts`.
- Al abrir se compilan más de unos 20 programas: alguien ha metido una pieza nueva en la primera imagen en vez de en la lista de `createArrivals`.
- La ciudad se queda sin coches, noria o rótulos: `finish()` ha fallado; lo dice la consola y el resto sigue.
- Mirando al sur no hay sierra: `facesSierra()` no la ve en el encuadre.
- El río no refleja nada pasados unos segundos en ordenador: `reflect()` espera a que esté todo (`complete`), porque elige una sola vez qué refleja.
- Se mide con la pestaña tapada: macOS la frena y salen el doble o el triple de segundos.

## Afecta a

`src/city/createCity.ts`, `arrivals.ts`, `afterwards.ts`, `landmarksWorker.ts`, `landmarks/{cut,raise,mason}.ts`, `columns.ts`, `quality.ts`, `format.ts`, `src/home/gauge.ts`, `scripts/murcia-city/{columns,textures}.py`, `scripts/inlineShaders.ts`, `vite.config.ts` (precargas y límites), `vercel.json`.

## La primera imagen también cuesta (23-12-2026)

En Safari un programa «compilado» no lo está del todo: la tarjeta lo termina la primera vez que dibuja con él, y tarda
tanto como compilarlo. Con todo listo, la primera imagen se quedaba entre 1,5 y 2,5 s parada en una primera visita.
Ahora cada malla se dibuja en una esquina de 8 × 8 píxeles en cuanto su programa está escrito (`createVanguard`, en
`arrivals.ts`), mientras se escriben los demás: la primera imagen baja a unos 115 ms y el total, medido en el motor de
Safari con programas nunca vistos, de 7,8-10,7 s a unos 3 s en este Mac.

Lo que solo sale de cerca (barandillas, copas de los árboles, el brillo de los faros en el asfalto) tiene cero copias o
está invisible desde lejos, y por eso no se dibujaba nunca en esa esquina: se pagaba entero al bajar hacia un edificio,
hasta un segundo parado por programa. `send` pone una copia de lo que no tenga ninguna y lo deja como estaba. Las salas
pasan sus piezas por la misma cola (`host.warm`), y las que llegan tarde entran en la ciudad ya enviadas. Medido en el
motor de Safari con programas nunca vistos y tamaño de móvil: los primeros trazos al entrar en el Romea bajan de unos 4,5 s a
0,7, y entrar, de 4,5-5,4 s a 3,7-3,9. La carga no cambia.

## Todo a la vez, y nada de preguntar (25-12-2026)

Raúl volvió a notarla lentísima. Medido en este Mac, en el motor de Safari y con programas nunca vistos: casi todo eran
esperas puestas en fila.

| Apple M1, 1440x900 | Antes | Ahora |
| --- | --- | --- |
| Primera visita | 4,4 a 5 s | 3,5 s |
| Segunda visita | 3,6 s | 2,3 s |
| Los datos de la ciudad, listos | 1,85 s | 0,85 s |
| La animación de carga, congelada | dos veces, 0,6 s cada una | nunca más de 0,16 s |

- **En Safari los programas se escriben de uno en uno**, 2,9 s los que se pedían al abrir. Se piden todos en el primer medio segundo (`announce`) y, mientras, se monta la ciudad.
- **Nadie pregunta a la tarjeta ni dibuja con ella hasta que están todos.** El primer dibujo con un programa espera a toda la cola, y con él se paraba la página y también la animación de carga, que comparte tarjeta.
- **Se abre sin los programas que solo ahorran trabajo** (`sparing.ts`): el muro sin toldos, la piedra maciza y el corazón macizo de los árboles se dibujan con el programa largo, que hace falta igual y se ve lo mismo. Los cortos se escriben después de los rótulos (`relieve`) y cada pieza cambia al suyo. `RELIEVED` descuenta ese trabajo de más al elegir los píxeles.
- **Las luces de las calles se pintan mientras se monta lo demás**: `cityWorker.ts` manda primero la ciudad y luego la luz. Nada que añada farolas propias (`spill`) puede construirse antes de que llegue (`lit`).
- **La lista de edificios rehechos (`REMADE`) crece cada día** y se comparaba entera con cada tejado: 0,27 s. Ahora, solo los que caen en ese cuadro.
- **Las fotos de los árboles de lejos** se piden con `ask` y se hacen con `develop` cuando todo está escrito, y no dentro de la primera imagen.
- **El remate del telón (0,9 s) empieza cuando están los programas**, y no después de la última prueba.

Se descartó calentar los programas mientras llegan los datos: el primer dibujo se quedaba 1,9 s esperando a los demás.

**Se ha roto si** la cifra de carga se queda quieta con la ciudad a medias (alguien ha llamado a `compileAsync`, `isReady` o
`render` antes de tiempo) o si pasados unos segundos sigue habiendo muros con `farWall` lejos de la cámara (`relieve` no ha acabado).

## Lo que llega después, por turnos (25-12-2026)

Los diez primeros segundos con la ciudad ya abierta daban tirones de hasta 0,2 s, y casi ninguno tenía una pieza grande a la
que echarle la culpa. Se buscó cronometrando cada llamada a la tarjeta: era la misma cola del apartado anterior. Mientras se
escribían los programas del teatro, la ciudad estrenaba una pieza del campanario, y ese primer dibujo esperaba a todos los demás.

- **Escribir y estrenar no coinciden nunca** (`Press`, en `shaders.ts`): con algo escribiéndose no se dibuja nada nuevo, y con alguien mandando piezas no se pide otro programa.
- **Quien está entrando en un sitio no espera a nadie**, y nadie se aparta más de 90 imágenes: quien manda puede estar esperando a que se suelte la ciudad.
- **Todo lo que dibuje algo por primera vez fuera de `arrivals`** tiene que ir dentro de `press.send` y esperar a `press.clear` (así lo hace el teatro en `taste`).

Primera visita en un M1, trece segundos desde que abre, vueltas alternas de las dos versiones:

| | Antes | Ahora |
| --- | --- | --- |
| Ordenador: tiempo parado en total | 0,78 a 0,95 s | 0,30 a 0,36 s |
| Ordenador: el peor parón | 147 a 161 ms | 62 a 72 ms |
| Tamaño de móvil: tiempo parado en total | 0,70 a 0,79 s | 0,19 s |
| Tamaño de móvil: el peor parón | 136 a 205 ms | 64 ms |

Se descartó repartir la talla de los monumentos en dos trabajadores: ahorra un 40 % de esa talla, pero solo la espera quien
vuelve, y una décima como mucho.

## Lo que solo se ve de cerca espera a que alguien baje (25-12-2026)

Los sombreadores más largos de la ciudad son los de los árboles con hojas y los de la piedra de cerca. Desde el aire no se
dibuja nada con ellos, y aun así se estrenaban todos en los primeros veinte segundos de cada visita, a 50 o 170 ms el parón.

- **`closer()` los trae cuando hacen falta**: alguien tiene un árbol o un muro lo bastante cerca (`wanted` en `trees.ts` y en `Beside`), o apoya la mano en un sitio al que se entra. Entre pieza y pieza espera a que se suelte la ciudad, y nunca con alguien volando o dentro de un sitio.
- **Hasta entonces, la foto de cada árbol hace de árbol también de cerca** (`uAlone`). Antes la foto se desvanecía al acercarse hubiera llegado el árbol o no, y quien bajaba pronto encontraba las plazas vacías.
- **Las farolas y las barandillas son cortas** y van en ratos muertos: pasados 20 segundos y sin dedo ni ratón encima.
- **Los árboles de media distancia no tienen sombreador propio**: son el de cerca con menos hojas (`uMid`). Cinco programas pasan a tres.
- **Ninguna espera tiene reloj propio.** `when()` pregunta en cada imagen de la ciudad y se olvida con ella: un `requestAnimationFrame` pendiente en una pestaña escondida la retendría en memoria después de soltarla.
- De paso se arregló que las palmeras no tenían tronco desde lejos: su sombreador lo descartaba justo cuando la copa pasaba a ser una foto.

**Se ha roto si** al bajar a la calle los árboles son planos pasados un par de segundos sin tocar nada (`closer` no ha acabado), o si al
abrir y sin acercarse a nada se escribe un programa con `uBoughs` (`wanted` se enciende desde el aire).

## La carga, sin un solo parón largo (26-12-2026)

Raúl, con un iPhone 11 Pro, se quejó del «lag cuando carga». Con las luces de la carga en marcha había cuatro o cinco parones de
entre 100 y 270 ms. Se buscó marcando cada paso de `createCity`, y casi ninguno era de la tarjeta: eran cálculos de una sola vez.

| Parón | Qué había | Cuánto |
| --- | --- | --- |
| 1 | El horizonte y Monteagudo (`buildHorizon`) | 84 a 105 ms |
| 2 | Las hojas de los árboles y cómo crecen (`plant`) | 129 a 156 ms |
| 3 | Dónde va cada árbol (`buildStreet`) | 187 a 214 ms |
| 4 | La Navidad, con sus mercadillos (`buildChristmas`) | 187 a 255 ms |
| 5 | Las fotos de los árboles de lejos (`develop`) | 106 a 273 ms |

- **Todo eso son generadores y pasa por `byTurns(…, breathe, LOADING)`**: trabaja 12 ms y suelta. `breathe` no espera a la imagen siguiente. Con turnos de 4 ms, como dentro de la ciudad, quien volvía a la web la veía 60 ms más tarde.
- **Quien no tenga a nadie esperando** (una prueba, otra pieza que lo quiere entero) llama a `atOnce`.
- **Los dos programas de las fotos de los árboles se piden los últimos** y sus fotos los esperan con el telón ya en marcha. Se escriben de uno en uno, así que pedidos antes retrasaban a los que sí hacen falta para abrir. Y dibujar con uno a medio escribir paraba la página, y con ella las luces. La espera tiene un tope de 2 s (`PATIENCE`): una tarjeta que no contesta no deja la ciudad detrás del telón.
- **Las primeras imágenes de prueba (`settling`) van de una en una**, dentro de `createCity`. `settle()` acaba lo que falte.
- **El resplandor de los pueblos** (`townMap`) sale de dos listas cortas por pueblo, una a lo ancho y otra a lo alto, en vez de una exponencial por pueblo en cada punto. El dibujo es el mismo.

Tres primeras visitas y tres repetidas de cada versión, alternadas en el mismo minuto, tamaño de móvil (375x812), Apple M1:

| | Antes | Ahora |
| --- | --- | --- |
| Primera visita: el peor parón | 208 a 277 ms | 65 a 94 ms |
| Primera visita: tiempo parado hasta verse la ciudad | 1,15 a 1,77 s | 0,65 a 0,79 s |
| Primera visita: se ve la ciudad | 3,49 a 3,92 s | 3,42 a 3,74 s |
| Quien vuelve: el peor parón | 183 a 204 ms | 54 ms |
| Quien vuelve: tiempo parado hasta verse la ciudad | 0,85 a 0,90 s | 0,39 a 0,40 s |
| Quien vuelve: se ve la ciudad | 2,33 a 2,51 s | 2,29 a 2,49 s |

Sin medir en un iPhone de verdad.

**Se ha roto si** algo nuevo de la carga se construye de un tirón: una función que tarde más de 10 ms en un ordenador es un tirón
en un teléfono. Que sea un generador con un `yield` en cada vuelta de su bucle.
