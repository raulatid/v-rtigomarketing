# Rótulos sobre los edificios y relojes en hora

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

1. **Cada edificio que se abre lleva su palabra encima** («SERVICIOS», «CASOS DE ÉXITO», «BLOG»), en neón fino, del color de sus focos, que suben hasta ella (`venues/signs.ts`, `venues/beacons.ts`). La palabra se pulsa igual que el edificio y responde al puntero.
2. **Mide siempre lo mismo en pantalla** (`SHARE`), mire desde donde mire la cámara, y **no se pisa con otra** (`clearance`). Si su edificio queda fuera del encuadre, la palabra se para entera en el borde como un letrero de dirección (`MARGIN`, `REACH`). En vertical llega mucho más lejos, porque un móvil apenas ve hacia los lados.
3. **Las letras son nuestras y son una línea, no un contorno** (`venues/signLetters.ts`): el recorrido del tubo de cada una. `venues/neon.ts` lo convierte en vidrio (`blow`) y calcula una vez el resplandor (`glow`), que va en la misma malla: una sola llamada de dibujo y ninguna tipografía que descargar. El tubo nunca baja de `THINNEST` píxeles, o en un móvil las letras se romperían.
4. **Los relojes de la torre de la Catedral y del Ayuntamiento dan la hora de Murcia** (`clocks.ts`), esté donde esté quien mira, con su cambio de hora. La aguja larga salta con cada minuto. La esfera de la torre es la real: cristal blanco con luz detrás, números arábigos, una raya por minuto y un rombo por hora.
5. **La piedra no lleva esfera ni agujas**: `landmarks/dials.ts` dice dónde están, y lo leen el cantero (el marco) y `clocks.ts` (la hora).

## Por qué

- Raúl pidió que «se sepa qué es cada cosa y que se puede hacer clic», sin tapar la ciudad, y que «el reloj de la catedral funcionara de verdad».
- La letra la eligió Raúl entre diez (diciembre de 2026): antes eran mayúsculas y minúsculas macizas en General Sans, y no le pegaban con la ciudad.
- Tallada con el edificio, la hora sería siempre la misma: los monumentos se construyen una vez, en un worker.

## Se ha roto si…

- Fallan `src/city/clocks.test.ts` o `src/city/venues/signs.test.ts`.
- Dos palabras se pisan al girar la ciudad, o una sale cortada en un móvil.

## Afecta a

`src/city/clocks.ts`, `src/city/landmarks/dials.ts`, `src/city/venues/signs.ts`, `src/city/venues/beacons.ts`, `src/city/venues/signLetters.ts`, `src/city/venues/neon.ts`
