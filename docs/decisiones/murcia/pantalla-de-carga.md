# Pantalla de carga: Murcia nace de la luz

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

Mientras se construye la ciudad se ve Murcia a oscuras bajo la nieve. De la luna sale un río de luces que baja del cielo, rodea la torre de la Catedral y, según avanza la carga, cada luz se va a su sitio: primero la torre, luego las calles, hasta el Segura. Al llegar al 100 % una ola de luz recorre la ciudad y lo que queda es el primer fotograma de la ciudad de verdad.

- **El tanto por ciento, en grande y dentro de la escena**, con «Cargando Murcia» debajo. La nieve y las luces le pasan por delante y por detrás.
- **La cifra es la carga real, suavizada** (`rise.ts`): nunca retrocede y, si la carga se atasca, sigue subiendo cada vez más despacio. Las luces siguen a la cifra, así que no pueden decir otra cosa.
- **Dura lo que dure la carga** (`timeline.ts`). Vale igual para segundo y medio que para doce: las luces tienen su propio reloj, que se acelera al final.
- **No alarga la espera.** El remate empieza en cuanto la tarjeta tiene los programas, y mientras dura recibe lo que falta (25-12-2026): quedan 0,92 s de remate (`SETTLED`; 1,15 s como mucho, `AT_MOST`) y la ciudad entra encima en 0,34 s.
- **Se dibuja en un worker** (`lightsWorker.ts`), con WebGL 2 y sin three. El hilo de la página se para mientras se monta la ciudad, y esto sigue.
- **Suelta la gráfica antes de que la ciudad dibuje.** Deja en la página una foto de su último fotograma, pierde el contexto y se cierra.
- **Antes del código ya hay algo que ver**: `vite.config.ts` escribe en la cabecera la ciudad a oscuras, el rótulo y una cifra que cuenta sola con CSS hasta el 8 % (`plates.ts`). El dibujo sigue desde ahí.
- **Para quien no la ve** es un `progressbar` con nombre, que avanza de diez en diez para no leerse en bucle.

### Las piezas

| Fichero | Qué lleva |
|---|---|
| `curtain.ts` | Lo que toca la página: el worker, la cifra del documento, el relevo |
| `timeline.ts`, `rise.ts`, `flight.ts` | Qué pasa y cuándo, en números. Con pruebas |
| `swarm.ts` | El río (`RIVERS`) y dónde cae cada luz. Con pruebas |
| `show.ts`, `shaders.ts`, `figure.ts` | El dibujo |
| `plates.ts` | Las imágenes, el primer pintado y el tamaño de la cifra |

**Tres imágenes por forma** (`public/city/`), sacadas de la propia ciudad: `poster` (todo encendido), `dusk` (el apagón) y `dusk-map` (arriba, cuándo se enciende cada punto; abajo, a qué distancia está). De ellas sale todo: los sitios de las luces son los puntos encendidos de verdad, y la profundidad con la que se mueve la cámara, la del mapa. La luna se busca sola en `dusk`.

### Cuando algo falta

| Caso | Qué se ve |
|---|---|
| Movimiento reducido | La ciudad encendida, fija, y la cifra; la apagada ni se descarga |
| Sin `OffscreenCanvas` o sin WebGL 2, o se pierde el contexto | La cifra, y la ciudad se va aclarando con ella |
| La ciudad falla | Se encienden todas las luces y se queda la imagen; la web funciona |
| Reintento tras `webglcontextlost` | La ciudad encendida y la cifra: no se apaga dos veces |
| Gráfica floja | Se dibuja más pequeño y con menos luces, hasta la mitad |

## Coste

Por fotograma en un Apple M1: 1,0 a 1,2 ms de gráfica en móvil (390 × 844 a densidad 2, 12.000 luces) y 1,7 a 2 ms en ordenador (1440 × 900, 24.000). El dibujo no pasa de 1,2 y 1,9 millones de píxeles (`PIXELS`). No descarga nada que no estuviera ya.

## Rehacer las imágenes

Siempre que cambie algo que se vea en el primer plano de la ciudad (un monumento, los árboles, la niebla, la luna, `ENTRY`). Con `npm run dev` en marcha:

```
python3 scripts/murcia-city/plates.py
```

y abrir la página que indica. Tarda menos de un minuto y deja los seis ficheros en `public/city`; el guion termina solo.

Si la pestaña se queda con el título «These lights are still on…», no ha pasado sola a la forma vertical: hay que abrirla otra vez con `?tall`. Sale desde que la ciudad se abre por etapas (coches, tranvía o noria aún no están en el primer plano, y sus luces tampoco). Hay que mirar `dusk.webp`: si de verdad queda algo encendido, ha cambiado un sombreador y toca poner al día la lista `CUTS` de `plates.js`.

Dos cosas están escritas en dos sitios y tienen que coincidir: la noche (`nightfall` en `plates.py`, `night` en `shaders.ts`) y el vuelo de entrada (`fly` y `ENTRY` en `createCity.ts`, copiados en `flight.ts`).

## Por qué

Es lo primero que ve cada visitante. Raúl pidió el 23 de diciembre de 2026 que indicara el porcentaje, porque sin él la gente intentaba arrastrar una imagen que no responde; y ese mismo día, que fuera más espectacular y sin luces de Navidad.

## Qué se descartó

- Una guirnalda de bombillas que se encendía con la cifra: Raúl la quitó.
- Barra, rueda o logo latiendo: es lo que tiene todo el mundo.
- Un círculo de luz que crece desde el centro: parece una máscara, no una ciudad.
- Bruma, halos y resplandores borrosos alrededor de la luz: ensucian la imagen y se ven falsos.
- Animarlo con CSS o en el hilo de la página: se congela justo entre el 80 % y el 100 %.
- Restar una imagen de la otra para sacar la luz: comprimidas, los bordes salen pintados de colores.

## Se ha roto si…

- Se nota un salto, de sitio o de color, al entrar la ciudad: hay que rehacer las imágenes.
- La luna desaparece al entrar la ciudad y vuelve luego: la trae `finish()` (`buildHeavens`, la primera de la cola) y en ese equipo no ha llegado a tiempo.
- El río no sale de la luna, o hace un nudo a su lado: `moonIn` ha encontrado otra cosa, o el primer recodo de `RIVERS` ya no le va.
- La cifra tapa la torre de la Catedral, se ve doble o se queda quieta mucho rato.
- La luz retrocede, o la ciudad está lista y se la hace esperar más de un segundo.
- Mientras carga, la portada empieza en negro en vez de en la ciudad a oscuras.
- Hay dos contextos WebGL a la vez cuando la ciudad ya se mueve.
- Fuera de Navidad (`src/city/season.ts`, hasta el 6 de enero de 2027) la ciudad va sin nieve y estas imágenes la tienen: antes de ese día hay que sacar otras abriendo la página con `?plain`, y publicarlas.

## Afecta a

`src/home/loading/`, `src/home/MurciaHome.tsx`, `src/home/home.css`, `vite.config.ts` (plugin `homeScene`), `scripts/murcia-city/plates.*`, `public/city/poster*.webp` y `public/city/dusk*.webp`.
