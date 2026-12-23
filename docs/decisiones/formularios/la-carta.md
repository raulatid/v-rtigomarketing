# Contacto es una carta

**Estado:** vigente · **Desde:** 2026-12-23, a petición del cliente («un formulario a la altura de esta web»; «que no haya auditoría, el principal CTA va a ser Contacto») · **Sustituye a:** el panel de vidrio de Contacto. Deja sin efecto, solo para este diálogo, lo que [vidrio ahumado](../interfaz/vidrio-ahumado.md) dice de la densidad C, y lo que [cabecera única](../interfaz/cabecera-unica.md) y [pila de capas](../interfaz/pila-de-capas.md) dicen de la cabecera por encima de él.

## Decisión

1. **Hay un solo formulario, Contacto, y es una carta que el visitante escribe a Vértigo**, sobre una mesa junto a una ventana, con la ciudad detrás. Cada campo es una frase que empieza la hoja y termina quien escribe («Me llamo…», «Mi email es…», «Os cuento…»), y la firma sale sola del nombre. Reserva y teléfonos van en el membrete del pie. `AuditSection` se queda para la portada antigua (`src/App.tsx`), con su aspecto de siempre.
2. **El servidor no se entera.** Los mismos tres campos, límites, señuelo y códigos de error ([backend](backend-de-formularios.md)). No se pregunta nada más, y nada de dinero.
3. **El sello cae cuando el servidor confirma, nunca antes.** Al enviar, la hoja se pliega, entra en el sobre y se vierte el lacre; el sello espera encima lo que tarde la respuesta. Con el éxito cae, el sobre sale volando sobre la ciudad y aparece la respuesta. Con un fallo, el sobre se abre y la carta vuelve a la mesa con sus dobleces, todo lo escrito y el error a la vista.
4. **El viaje es un dibujo, no el formulario.** El formulario real sigue en su sitio, invisible, durante el viaje; el estado, el foco y lo que oye un lector de pantalla salen de él. Si el dibujo no llega a cargarse, el formulario funciona igual sin él. Un clic durante el sellado o el vuelo salta a la respuesta.
5. **Lo que viaja con la página es una hoja de papel liso** (`contactSection.css`). La ventana, la mesa, la textura, la pluma, el sobre y el sello se piden al pasar el puntero o el foco por el botón (`preloadLetter`). En móvil no se piden la ventana, la mesa ni la pluma.
6. **Intro pasa a la línea que falta** y solo envía cuando no falta ninguna. En el mensaje es un salto de línea.
7. **La cabecera se esconde mientras se escribe.** Va por encima de todos los paneles y en el móvil el logotipo caía sobre la primera línea. Vuelve al cerrar.
8. **El foco vuelve a quien abrió la carta:** al botón de la cabecera o, si se abrió desde un caso o un servicio (`openRequest`), al botón que la pidió, si sigue en la página.
9. **En el móvil la hoja tapa la ciudad y lo dice** (`onCoverChange`), para que quien la dibuja la pare mientras se escribe. Deja de decirlo al enviar: el sobre vuela sobre una ciudad en marcha.
10. **Los dos enlaces legales están aquí,** junto al botón. El del aviso legal solo estaba en la auditoría.
11. **Con movimiento reducido hay fundidos:** ni pliegue, ni sobre, ni vuelo; el botón dice «Enviando…» y aparece la respuesta.
12. **Sin segundo contexto WebGL y sin dependencias.** Las piezas son imágenes generadas con un trazador de rayos propio (`scripts/letter-art/`) y se mueven con `transform` y `opacity`.

## Por qué

El formulario es donde una visita se convierte en cliente. Una carta se entiende sin instrucciones, y la espera del servidor, que antes era un botón parado, pasa a tener sentido: es lo que se tarda en sellarla.

## Qué se descartó

- Dos cartas, una para la auditoría y otra para Contacto: duró unas horas, hasta que el cliente quitó la auditoría.
- Un paso por pregunta: son más pasos que antes.
- Que el sobre vuele mientras se espera: si luego falla, se ha mentido.
- Desenfocar la ciudad con `backdrop-filter` a pantalla completa: cuesta fotogramas sobre el lienzo.

## Se ha roto si…

- El sello cae, o aparece la respuesta, antes de que el servidor conteste (`letter/journey.test.ts`).
- Un fallo de envío borra algo de lo escrito (`ContactSection.test.tsx`).
- El formulario pide algo más que nombre, email y mensaje, o pierde uno de los dos enlaces legales (`ContactSection.test.tsx`, «what the letter asks for…»).
- La carta necesita `letter/letter.css` para poder usarse.
- La ciudad sigue parada mientras vuela el sobre en el móvil, si su dueño atiende `onCoverChange` (`ContactSection.test.tsx`, «covering the scene»).

## Afecta a

`src/components/ContactSection.tsx`, `src/components/ContactDialog.tsx`, `src/components/contactSection.css`, `src/components/letter/`, `src/components/claimDialog.css` (conserva el vidrio que compartía con Contacto), `public/textures/letter/`, `scripts/letter-art/`
