# Por año nuevo, unos fuegos artificiales escriben FELIZ 2027 en el cielo de Murcia

**Estado:** vigente · **Desde:** 2027-01-02 · **Hasta:** el 7 de enero de 2027, con el resto de la Navidad (`season.ts`)

## Decisión

1. **Suben desde los tejados, uno por letra.** Nueve cohetes, cada uno con su estela de ascuas; cada uno estalla en el centro de su letra, las estrellas van a su sitio, cuelgan ardiendo y goteando unos cinco segundos y al final llueven todas a la vez, con tres palmeras de oro. Mientras, flores de colores a los lados; en una pantalla vertical, debajo de las letras.
2. **Es lo primero que pasa en el cielo** (a los dos segundos de llegar el cielo a la ciudad) y se repite cada 55 a 80 segundos. Mientras dura no salen ni el trineo, ni el avión, ni la tormenta.
3. **La cámara levanta la vista** entre 7 y 13 grados con los primeros cohetes y la baja mientras cae lo último, para que el texto tenga cielo y no pise los rótulos ni la luna. Solo si la ciudad gira sola: con la mano en ella (o hasta 5 segundos después) no se mueve, y el espectáculo espera si el texto no cabe entero por encima de los rótulos.
4. **No sale** en el mapa, en una ventana, de camino a un edificio, con el puntero sobre un rótulo, ni sin cielo en la imagen. Si se abre el mapa a mitad, se apaga en medio segundo y vuelve a salir al poco de cerrarlo. Quien pide menos movimiento no lo ve.
5. **Va centrado para la mitad del espectáculo:** se calcula hacia dónde va la cámara, que no para.

## Cómo está hecho

- **Una sola llamada y un solo programa.** Cada chispa es una tira con su estela; la tarjeta calcula dónde está en cada segundo a partir de dónde salió, cómo la frena el aire y cómo cae. En cada imagen solo se le dice la hora. El resto del tiempo no se dibuja.
- **La luz en la ciudad** sale de sumar un poco a `uSkyLight`, que ya leen la nieve, los tejados y el río: no cuesta nada. Vuelve exactamente a la que había.
- `fireworksShow.ts` son solo números (letras, tiempos, colores); `fireworks.ts`, dónde va; `fireworksShader.ts`, cómo se dibuja.

## Por qué

- La luz de la ciudad sube y baja despacio a propósito: con cada estallido por separado parpadeaba tres veces en un segundo, que es el límite a partir del cual puede hacer daño. Lo vigila `fireworks.test.ts`.
- Las chispas más finas que un punto de la pantalla se dibujan de ese ancho y más tenues; si no, parpadean.

## Se ha roto si…

- Una letra sale cortada por el borde o bajo la cabecera en 375×812, 1440×900 u 812×375.
- La cámara da un salto al coger la ciudad, abrir el mapa o entrar en un edificio en mitad del espectáculo.
- Al acabar, la ciudad se queda más clara que antes.
