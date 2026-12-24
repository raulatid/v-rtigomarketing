# Uno se monta en la noria

**Estado:** vigente · **Desde:** 24 de diciembre de 2026

## Decisión

1. **Se monta pulsando la noria del Plano de San Francisco** (`Door` en `extra.ts`, `wheel.ts`). Como el campanario, no es una sección: ni menú, ni rótulo, ni panel. Al pasar el ratón sus leds se vuelven dorados y gira más deprisa; cada 8,5 s lo insinúa ella sola. Blanca ya lo es, y con más brillo no se notaba. El blanco mide al menos 52 px con el dedo, y no responde si la tapa un edificio. Hay un botón oculto para teclado y lector de pantalla.
2. **La cabina baja a buscarte.** Al pulsar, la noria se acelera sin tirones y para una cabina en la plataforma antes de que se llegue. Se entra por la puerta, se cierra y uno se sienta.
3. **Una vuelta dura unos 45 s con alguien dentro** y dos minutos sin nadie. Arriba va más despacio, y lo recupera abajo (`rideAt`). No para nunca: se sale cuando se quiera.
4. **Quien no toca nada ve lo mejor**: la catedral y el río al subir y arriba, los tejados y el Malecón al bajar, la pasarela abajo (`gazeAt`). En cuanto se arrastra, manda la mano y ya no vuelve sola.
5. **Se sale por una ventana**, la que tenga más sitio delante, sin cruzar hierro, cabinas ni árboles (`wayOut`). La cámara se vuelve y deja la noria entera en el cuadro.
6. **La noria fina solo existe mientras hay alguien** (`venues/wheelRide.ts`): siete cabinas, la estructura con sus bridas y los leds uno a uno. Sustituye a la de la ciudad con el mismo giro, y al salir se devuelve todo.
7. **Se prepara durante el vuelo, no antes.** Está lista en alrededor de un segundo y el vuelo dura 2,4: tenerla hecha de antemano no ganaba nada.
8. **Con el movimiento reducido no gira ni se balancea**: se está quieto en cuatro alturas, 13 s en cada una, y se pasa de una a otra con un fundido.
9. **Sin sonido.** El botón solo está en el campanario.
10. **Solo en Navidad**, como la propia noria. En esas fechas se retiran los cinco árboles jóvenes cuyas ramas se meterían en las cabinas (`wheelRoom.ts`); la higuera grande se queda.

## Por qué

- Raúl pidió «cuando pulse la noria quiero montarme en primera persona».
- **El cristal es lo que más cuesta**: llena la pantalla. Lo limpio del centro casi no calcula nada, el vaho y las gotas solo en los bordes, y los leds reflejados se descartan antes de medir ángulos.

## Qué es real y qué supuesto

- **Real:** hay noria en Navidad en el Plano de San Francisco, y lo que se ve desde ella es la ciudad de datos reales.
- **Supuesto:** el sitio exacto y la orientación, el tamaño (30 cabinas, 29 m), el modelo de cabina con sus bancos de madera, la plataforma y los colores de los leds. Ninguna marca ni logotipo.

## Se ha roto si…

- Falla `src/city/wheel.test.ts` o `src/city/venues/wheelRide.test.ts`: recorren la vuelta, la entrada y la salida, y miden que nada se atraviese. Avisan también si cambian en `glsl.ts` o `trace.ts` los sitios que se retocan de la nieve y de los leds.
- Al llegar se ven dos cabinas en el mismo sitio, o al salir falta la estructura.

## Sin comprobar

Un teléfono de verdad y un ordenador con Windows.

## Afecta a

`src/city/wheel.ts`, `src/city/wheelRoom.ts`, `src/city/venues/wheel*.ts`, `src/city/extra.ts`, `src/city/venues/visits.ts`, `src/city/venues/venue.ts`, `src/city/venues/belfryDoor.ts`, `src/city/createCity.ts`, `src/home/MurciaHome.tsx`
