# Una barca por el Segura

**Estado:** vigente · **Desde:** 25 de diciembre de 2026

## Decisión

1. **Se coge pulsando la sardina gigante del río**, o la barca amarrada junto a ella (`Door` en `venues/boatDoor.ts`). No es una sección: ni menú, ni rótulo, ni panel. Con la mano encima, el chorro sube el doble y se enciende el farol; como un teléfono no tiene mano que se pose, la sardina sopla sola cada 8,5 s. El blanco mide al menos 56 px con el dedo y no responde si la tapan las casas de la orilla. Hay botón oculto para teclado y lector de pantalla.
2. **Se va sentado al timón, con la proa delante, y la barca ya está andando** a la mitad de su velocidad. Quien no toca nada ve el río entero: sigue el cauce, rodea pilas y sardina, y da la vuelta en los finales.
3. **El mando está en la barca, no en una capa encima.** Se arrastra el timón: a los lados gira, hacia arriba va más deprisa, hacia abajo frena y da marcha atrás. Arrastrar en cualquier otro sitio es mirar, y no cambia el rumbo. Pulsar el agua es ir allí. Flechas y WASD hacen lo mismo que el timón.
4. **La marcha se queda puesta al soltar**, y el rumbo se endereza con el cauce: con un solo dedo se conduce un momento y luego se mira. Un segundo dedo puede mirar mientras el primero lleva el timón.
5. **Sin texto en pantalla.** Se entiende porque el timón se mueve solo desde el principio y se enciende hasta que alguien lo coge.
6. **Dos finales con motivo a la vista**: una línea de boyas ante el azud del Malecón, donde el agua cae, y otra pasada La Fica, donde el río se cierra con cañas. La barca frena sola y solo puede dar la vuelta; si se insiste, la da ella.
7. **Los límites empujan, no golpean**: cerca de un muro, una pila o la sardina, la velocidad hacia él se va a cero y el casco resbala de lado (`Hull` en `boatPlan.ts`).
8. **El agua, las orillas, los puentes por debajo y los molinos vistos a ras de río solo existen a bordo.** La ciudad es la misma; se le cambia la hoja de agua y se le añade lo que desde arriba no se ve.
9. **La sardina ya no la hace `landmarks/riverside.ts`** sino `venues/sardine.ts`, en el trozo que llega después de abrir. De lejos se dibuja una de menos de 1.500 triángulos y a menos de 190 m la fina.
10. **Con el movimiento reducido no hay travesía**: ocho sitios del río, 13 s en cada uno, con un fundido entre ellos. Las flechas pasan de uno a otro.
11. **El manejo es un módulo aparte** (`venues/helm.ts`), sin three.js ni dibujo, el mismo para la barca y el helicóptero.
12. **Sin sonido.**

## Por qué

- Raúl pidió «que si pulsas la sardina puedas coger una barca e ir por el río. Cuando llegas al final solo te deja dar la vuelta».
- **Un mando dibujado encima** (una palanca en la esquina) se descartó: tapa la vista y parece un juego. Mirar y conducir con el mismo gesto, también: cada vez que se miraba a un lado, la barca se iba a la orilla.
- **El agua de la ciudad está hecha para verse desde arriba** y a metro y medio eran manchas grandes. Aquí lleva tres tamaños de onda, el espejo de las orillas y un depósito de olas de 46 m que va con la barca y hace la estela (`Tank`).
- **Cada mirada al espejo tiene que solapar con la siguiente**: con siete sueltas se veían siete copias de cada ventana, en anillos como los de un mapa.

## Qué es real y qué supuesto

- **Real:** el cauce y los muros (Catastro e IGN, los de la ciudad), los seis puentes, el azud, la sardina con su chorro, los molinos y las luces rojas y verdes de Navidad. En la Feria hay paseos en barca por ese tramo.
- **Mirado en fotos, sin medir:** el carrizo pegado al muro norte, los pliegues, el ojo y las escamas de la sardina, la pátina, y el estuco desconchado y manchado de los molinos.
- **Supuesto:** la barca (modelo propio, sin marca), el dibujo de cada puente por debajo, las adelfas y piedras una a una, las dos líneas de boyas, las cañas que cierran el este y los focos bajo el agua que alumbran la sardina.

## Se ha roto si…

- Sale en la consola «a piece was not sent ahead»: una pieza se entrega con `handOver` sin haberla medido antes (`computeBoundingSphere`), y three la mide después de subirla, cuando ya no tiene datos. `boatRide.test.ts` lo repite con una tarjeta de mentira que también olvida.
- Falla `boatPlan.test.ts` (recorre el río entero, los finales y los choques), `boatRide.test.ts` (la visita completa sin tarjeta gráfica), `helm.test.ts`, `boatBanks.test.ts`, `boatVaults.test.ts` o `sardine.test.ts`.
- Cambia en la ciudad la forma del Puente Viejo, de un tablero o de los molinos y no aquí: lo de a bordo va dos centímetros por delante y asomaría la pieza de debajo (`boatVaults.ts`, `boatMills.ts`).
- Al salir la ciudad se queda sin luces en el río o sin matas en la orilla: `dress` no ha devuelto lo que quitó.

## Sin comprobar

Un teléfono de verdad y un ordenador con Windows.

## Afecta a

`src/city/venues/{helm,boat*,sardine,craftShader,plainCraft,skyline}.ts`, `src/city/venues/{doors,visits,venue}.ts`, `src/city/landmarks/{riverPlan,riverside}.ts`, `src/city/{scenery,riverLights,createCity,afterwards,glsl}.ts`, `src/home/useAirControls.ts`
