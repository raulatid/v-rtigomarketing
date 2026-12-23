# Rótulos sobre los edificios y relojes en hora

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

1. **Cada edificio que se abre lleva su palabra encima** («Servicios», «Casos de éxito», «Blog»), con volumen, del color de sus focos, que suben hasta ella (`venues/signs.ts`, `venues/beacons.ts`). La palabra se pulsa igual que el edificio y responde al puntero.
2. **Mide siempre lo mismo en pantalla** (`SHARE`), mire desde donde mire la cámara, y **no se pisa con otra** (`clearance`). Si su edificio queda fuera del encuadre, la palabra se para entera en el borde como un letrero de dirección (`MARGIN`, `REACH`). En vertical llega mucho más lejos, porque un móvil apenas ve hacia los lados.
3. **Las letras son un fichero generado** (`signLetters.ts`, con `scripts/murcia-city/letters.py`): la tipografía no se descarga para dibujarlas.
4. **Los relojes de la torre de la Catedral y del Ayuntamiento dan la hora de Murcia** (`clocks.ts`), esté donde esté quien mira, con su cambio de hora. La aguja larga salta con cada minuto. La esfera de la torre es la real: cristal blanco con luz detrás, números arábigos, una raya por minuto y un rombo por hora.
5. **La piedra no lleva esfera ni agujas**: `landmarks/dials.ts` dice dónde están, y lo leen el cantero (el marco) y `clocks.ts` (la hora).

## Por qué

- Raúl pidió que «se sepa qué es cada cosa y que se puede hacer clic», sin tapar la ciudad, y que «el reloj de la catedral funcionara de verdad».
- Tallada con el edificio, la hora sería siempre la misma: los monumentos se construyen una vez, en un worker.

## Se ha roto si…

- Fallan `src/city/clocks.test.ts` o `src/city/venues/signs.test.ts`.
- Dos palabras se pisan al girar la ciudad, o una sale cortada en un móvil.

## Afecta a

`src/city/clocks.ts`, `src/city/landmarks/dials.ts`, `src/city/venues/signs.ts`, `src/city/venues/beacons.ts`, `src/city/venues/signLetters.ts`, `scripts/murcia-city/letters.py`
