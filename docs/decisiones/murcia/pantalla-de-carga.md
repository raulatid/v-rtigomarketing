# Pantalla de carga: el encendido de Murcia

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

Mientras se construye la ciudad se ve Murcia sin luz bajo la nieve, con el Cristo de Monteagudo encendido y solo en el horizonte. La luz llega a la Catedral, sube por la torre y sale por las calles hasta la huerta según avanza la carga. Acaba en el primer fotograma de la ciudad, ya con su movimiento, y el relevo no se nota.

- **Tres imágenes por forma** (`public/city/`), sacadas de la propia ciudad: `poster` (todo encendido), `dusk` (el apagón) y `dusk-map` (arriba, cuándo se enciende cada punto; abajo, a qué distancia está). Son más anchas y más altas que cualquier pantalla (2,4:1 y 3:4) para que `cover` ajuste siempre por la altura, como hace la cámara.
- **El orden es el de las calles**, no un círculo que crece: la corriente sale de la plaza de la Catedral y corre por la calzada más deprisa que por las manzanas. Cada farola enciende su charco entero; las ventanas van por su cuenta.
- **Se dibuja en un worker** (`src/home/loading/lightsWorker.ts`), con WebGL 2 y sin three. El hilo de la página se para varias veces mientras se monta la ciudad, y el dibujo sigue.
- **El avance es el real, suavizado** (`rise.ts`): nunca retrocede, no va más rápido que un encendido que se pueda ver y, si la carga se atasca, sigue acercándose cada vez más despacio. Mientras tanto nieva, las ventanas titilan y el puntero va encendiendo luces a su paso.
- **No alarga la espera.** Con la ciudad lista quedan 0,8 s de remate (`AT_MOST`, 0,86 s como mucho) y la ciudad entra encima en 0,34 s.
- **El primer pintado no espera al código**: `vite.config.ts` escribe en la cabecera la precarga de `dusk` y las reglas que lo pintan (`plates.ts`), y el telón arranca exactamente donde está esa imagen.
- **El tanto por ciento, a la vista.** Una guirnalda de bombillas de colores se enciende de una en una (`garland.ts`), con la cifra debajo y «Cargando Murcia». La cifra es la misma que mueve la luz de las calles, así que no puede decir otra cosa. Está en el HTML desde el primer pintado (`WAIT_MARKUP`), se dibuja en el mismo worker y el puntero es el de espera hasta que la ciudad se deja tocar.
- **Para quien no la ve** es un `progressbar` con nombre, que avanza de diez en diez para no leerse en bucle.

### Cuando algo falta

| Caso | Qué se ve |
|---|---|
| Movimiento reducido | El cartel encendido, fijo; el apagado ni se descarga |
| Sin `OffscreenCanvas` | El apagón se funde con el cartel encendido, por CSS |
| Sin WebGL 2, o el telón pierde su contexto | Lo mismo |
| La ciudad falla | Se encienden todas las luces y se queda el cartel; la web funciona |
| Reintento tras `webglcontextlost` | El cartel encendido: la ciudad no se apaga dos veces |
| Gráfica floja | El telón se dibuja más pequeño, hasta un 45 % |

## Rehacer las imágenes

Siempre que cambie algo que se vea desde el aire (un monumento, la niebla, el cielo, `ENTRY`). Con `npm run dev` en marcha:

```
python3 scripts/murcia-city/plates.py
```

y abrir la página que indica. Tarda menos de un minuto y deja los seis ficheros en `public/city`; el guion termina solo. Si la pestaña se queda con el título «These lights are still on…», ha cambiado un sombreador de la ciudad: hay que poner al día la lista `CUTS` de `plates.js`.

Dos cosas están escritas en dos sitios a la vez y tienen que coincidir: la noche (`nightfall` en `plates.py`, `night` en `shaders.ts`) y el vuelo de entrada (`fly` y `ENTRY` en `createCity.ts`, copiados en `flight.ts`).

## Por qué

Es lo primero que ve cada visitante, y Raúl la pidió espectacular. El encendido de Navidad es algo que Murcia reconoce.

La primera versión iba sin cifra. Raúl la vio y pidió el porcentaje: sin él, quien llega cree que la ciudad ya está y se pone a arrastrar una imagen que no responde (23 de diciembre de 2026).

## Qué se descartó

- Barra, rueda o logo latiendo: es lo que tiene todo el mundo. La cifra se lleva en la guirnalda, que es de la escena.
- Un círculo de luz que crece desde el centro: parece una máscara, no una ciudad.
- Restar una imagen de la otra para sacar la luz. Con las dos comprimidas, los bordes salían pintados de colores; por eso la luz propia se lee desenfocada.
- Animarlo con CSS o en el hilo de la página: se congela justo entre el 80 % y el 100 %.
- Los carteles de antes, a 16:9: en una ventana de 1920 × 950 el relevo saltaba un 12 %.

## Se ha roto si…

- Se nota un salto, de sitio o de color, al entrar la ciudad: hay que rehacer las imágenes.
- La nieve se para mientras carga, o la cifra se queda quieta mucho rato.
- La cifra y las bombillas dicen cosas distintas, o tapan la torre de la Catedral en un teléfono.
- La luz retrocede, o la ciudad está lista y se la hace esperar más de un segundo.
- Sin JavaScript de por medio, la portada empieza en negro en vez de en la ciudad a oscuras.
- Fuera de Navidad (`src/city/season.ts`, hasta el 6 de enero de 2027) la ciudad va sin nieve y estas imágenes la tienen: antes de ese día hay que sacar otras abriendo la página con `?plain`, y publicarlas.

## Afecta a

`src/home/loading/`, `src/home/MurciaHome.tsx`, `src/home/home.css`, `vite.config.ts` (plugin `homeScene`), `scripts/murcia-city/plates.*`, `public/city/poster*.webp` y `public/city/dusk*.webp`.
