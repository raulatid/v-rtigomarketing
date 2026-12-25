# Uno se monta en la noria

**Estado:** vigente · **Desde:** 24 de diciembre de 2026

## Decisión

1. **Se monta pulsando la noria del Plano de San Francisco** (`Door` en `extra.ts`, `wheel.ts`). Como el campanario, no es una sección: ni menú, ni rótulo, ni panel. Al pasar el ratón sus leds se vuelven dorados y gira más deprisa; cada 8,5 s lo insinúa ella sola. Blanca ya lo es, y con más brillo no se notaba. El blanco mide al menos 52 px con el dedo, y no responde si la tapa un edificio. Hay un botón oculto para teclado y lector de pantalla.
2. **La cabina baja a buscarte.** Al pulsar, la noria se acelera sin tirones y para una cabina en la plataforma antes de que se llegue. Se entra por la puerta, se cierra y uno se sienta.
3. **Una vuelta dura unos 50 s con alguien dentro** y dos minutos sin nadie. Arriba va más despacio, y lo recupera abajo (`rideAt`). No para nunca: se sale cuando se quiera.
4. **Quien no toca nada ve lo mejor**: la catedral y el río al subir y arriba, los tejados y el Malecón al bajar, la pasarela y, al pasar por abajo, la cabina de delante con la catedral detrás, como al sentarse (`gazeAt`). En vertical, lo primero que se tiene en el centro es esa cabina. Se inclina lo justo para que ni un radio ni la cabina vecina le tapen la torre (`leanAt`). En cuanto se arrastra, manda la mano y ya no vuelve sola.
5. **Se sale por una ventana**, la que tenga más sitio delante, sin cruzar hierro, cabinas ni árboles (`wayOut`). La cámara se vuelve y deja la noria entera en el cuadro.
6. **La noria fina solo existe mientras hay alguien** (`venues/wheelRide.ts`): siete cabinas, la estructura con sus bridas y los leds uno a uno. Sustituye a la de la ciudad con el mismo giro, y al salir se devuelve todo.
7. **Se prepara durante el vuelo, no antes.** Está lista en alrededor de un segundo y el vuelo dura 2,4: tenerla hecha de antemano no ganaba nada.
8. **Con el movimiento reducido no gira ni se balancea**: se está quieto en cuatro alturas, 13 s en cada una, y se pasa de una a otra con un fundido.
9. **Sin sonido.** El botón solo está en el campanario.
10. **Solo en Navidad**, como la propia noria. En esas fechas se retiran los cinco árboles jóvenes cuyas ramas se meterían en las cabinas (`wheelRoom.ts`); la higuera grande se queda.

11. **Es el doble de grande que la real, a propósito.** Mide 58 m (eje a 31, radio 26,6, 42 cabinas) y la del Plano de San Francisco, 30. Las cabinas solo crecen un cuarto, para que por dentro sigan siendo de seis personas. Es otra licencia de tamaño, como el Cristo de Monteagudo (2,2×), el santuario de la Fuensanta (1,5×) y la luna (5×).
12. **De lejos la dibujan líneas de luz y de cerca los leds uno a uno.** Desde dentro, las líneas aparecen entre los 14 y los 42 m: sin ellas la llanta de enfrente se veía apagada.
13. **Mientras se vuela hacia ella, se sube o se sale, no se añade nada a la ciudad** (`onTheWay` en `visits.ts`); con uno sentado, sí. Los edificios con todo su detalle entran de uno en uno, nunca varios en la misma imagen.
14. **La cabina es un salón, no una cesta** (25 de diciembre). Dos bancos corridos tapizados en marrón, con ribete y costuras; una línea de luz ámbar alrededor del techo que mancha el techo y lo alto de los montantes; claraboya con marco; montantes gris claro y barandilla de acero apoyada en el alféizar.
15. **Los respaldos se apartan de la vista.** En la cabina de uno asoman cuatro dedos sobre el alféizar. En las demás se ve entero el del fondo, y el que daría la espalda a quien mira está bajado: se cambian cuando esa cabina pasa justo por encima o por debajo, que es cuando no se ve por dentro (`HITHER` y `YONDER` en `wheelCabin.ts`).

## Por qué

- Raúl la vio con 29 m y dijo «el problema es que la noria es pequeña creo yo». Se probó a ×1, ×1,5, ×1,8 y ×2,2: se lee bien entre las dos últimas.
- Raúl pidió «cuando pulse la noria quiero montarme en primera persona».
- Raúl mandó una imagen de cómo quería la cabina: de ahí el banco, la luz y la barandilla.
- **El cristal es lo que más cuesta**: llena la pantalla. Lo limpio del centro casi no calcula nada, el vaho y las gotas solo en los bordes, y los leds reflejados se descartan antes de medir ángulos.

## Qué es real y qué supuesto

- **Real:** hay noria en Navidad en el Plano de San Francisco y mide 30 m (orm.es, 2023; murcia365, 2026), y lo que se ve desde ella es la ciudad de datos reales.
- **Cambiado a sabiendas:** su altura, 58 m, y sus 42 cabinas.
- **Supuesto:** el sitio exacto y la orientación, el modelo de cabina con sus bancos tapizados, la plataforma y los colores de los leds. Ninguna marca ni logotipo.

## Se ha roto si…

- Falla `src/city/wheel.test.ts` o `src/city/venues/wheelRide.test.ts`: recorren la vuelta, la entrada y la salida, y miden que nada se atraviese. Avisan también si cambian en `glsl.ts` o `trace.ts` los sitios que se retocan de la nieve y de los leds.
- Al llegar se ven dos cabinas en el mismo sitio, o al salir falta la estructura.

## Sin comprobar

Un teléfono de verdad y un ordenador con Windows.

## Afecta a

`src/city/wheel.ts`, `src/city/wheelRoom.ts`, `src/city/venues/wheel*.ts`, `src/city/extra.ts`, `src/city/venues/visits.ts`, `src/city/venues/venue.ts`, `src/city/venues/belfryDoor.ts`, `src/city/createCity.ts`, `src/home/MurciaHome.tsx`
