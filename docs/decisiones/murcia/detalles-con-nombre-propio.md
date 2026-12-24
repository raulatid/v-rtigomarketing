# Detalles con nombre propio en la ciudad

**Estado:** vigente · **Desde:** 24 de diciembre de 2026

## Contexto

La ciudad es la Murcia real, pero Raúl quiere que también tenga vida suya: sitios y personajes que quien vuele por ella pueda descubrir.

## Decisión

- **La oficina de Vértigo, en la avenida de la Libertad** (`src/city/office.ts`, `landmarks/libertad.ts`, medidas comunes en `landmarks/officePlan.ts`): la fachada nueva sobre la oficina que era de Gesa Mediación, copiada de una foto de Raúl. La chapa, el hueco y la barandilla son piedra y van en la malla de `almacenes`; los tubos azules, la pantalla, el rótulo y el interior son una sola llamada que llega después de abrir. La planta baja y el interior son inventados y no llevan marcas de nadie.
- **El joven que juega a la consola, junto a la plaza de toros** (`src/city/player.ts`, dibujado en `playerFigure.ts`, el sitio en `playerWindow.ts`). Lo pidió Raúl el 24 de diciembre: «de este edificio, la segunda planta, segunda ventana hacia la izquierda déjalo encendido y con un joven fumando y con la play», y lo corrigió ese día: «la luz es justo arriba, en la tercera perdon». Es la ventana de la tercera altura contando la baja, la más cercana al bloque que sale a la calle, encima de otra que ya estaba encendida; centro en (676.81, 8.87, -130.64). La casa y su fachada son las de los datos; **el joven y su habitación son inventados** y no son nadie: unos veinticinco años, con bigote fino y un poco de pelo en la barbilla («la perilla es poco pelo en la barbilla»), sudadera, auriculares al cuello y un cigarro. Ni la consola, ni el mando, ni lo que sale en la pantalla son de ninguna marca ni de ningún juego. Es una sola llamada de dibujo que llega después de abrir y comparte lienzo con la oficina. A esa ventana, y solo a ella, se le ha quitado el toldo que le tocaba (`hung` en `glsl.ts`). De lejos se la encuentra por el azul de la tele, que cambia; no lleva halo.
- **Se pulsan y la cámara va hasta ellos** (`src/city/closeups.ts`). Raúl, el 24 de diciembre, con una captura de la ventana del joven: «si pulso en la ventana quiero que haga zoom». Vale para esa ventana y para la oficina. La cámara llega de frente, la mano la inclina un poco a los lados, y se sale con el botón, con Esc, alejando o pulsando otra vez: vuelve a donde estaba. Solo responde si se ve desde ahí: `covered()` mira que ningún edificio lo tape. No tiene rótulo; en ordenador lo dice el cursor.
- **Solo en la ciudad 3D.** Las páginas de ciudad y los textos legales siguen sin decir que haya oficina en ningún sitio, salvo que Raúl lo pida.

## Consecuencias

- La medida de la fachada sale de deshacer la perspectiva de la foto: puede haber unos 30 cm de error en las alturas.
- Lo que se añada de este tipo va aquí, con la frase de Raúl que lo pidió y lo que haya de inventado.
