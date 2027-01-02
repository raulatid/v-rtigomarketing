# Documentación de vgc

Índice de las decisiones vigentes. Si vas a cambiar algo de un área, lee antes su decisión y su archivo de trampas.

## Reglas de esta documentación

1. **Idioma:** la documentación vigente se escribe en español. El código, los identificadores, los nombres de archivos de código y los mensajes de commit siguen en inglés. Lo archivado se queda en su idioma original.
2. **Una decisión por archivo, siempre en estado actual.** Si una decisión cambia, se reescribe; la versión anterior queda en git o en `archivo/`. No se acumulan enmiendas.
3. **Los números no se copian, se enlazan.** Se cita la constante y su archivo («`CAMERA_DISTANCE` en `murciaConfig.ts`»), no su valor. El porqué de cada cifra vive en el comentario junto a la constante.
4. **Campos de una decisión:** estado, desde cuándo y a qué sustituye; decisión; por qué; qué se descartó; se ha roto si…; afecta a (rutas).
5. **Las trampas** (errores conocidos y comportamientos que parecen bugs pero son intencionados) van en `trampas/`, agrupadas por área.

## Documentación anterior

La migración por áreas terminó el 2026-10-20. La documentación anterior está archivada entera:
- [`archivo/DECISIONS.md`](archivo/DECISIONS.md), [`archivo/ARCHITECTURE.md`](archivo/ARCHITECTURE.md) y [`archivo/adr/`](archivo/adr/). Cada entrada lleva una marca (**Migrada**, **Sustituida**, **Historia** o **Principio genérico**) que dice adónde fue lo vigente.
- [`archivo/PROJECT_MEMORY.md`](archivo/PROJECT_MEMORY.md) y [`archivo/ENGINEERING_PRINCIPLES.md`](archivo/ENGINEERING_PRINCIPLES.md), sin marcas apartado por apartado. El primero llevaba mucho tiempo desfasado: el detalle de lo que se hizo está en los commits y el porqué, en las decisiones. El segundo eran principios genéricos que ya cubren `CLAUDE.md` y las decisiones.

Todo eso es historia, no fuente, y puede contradecir el código. Las citas por nombre que quedan en comentarios de código («DECISIONS §6», «ADR 013», «ARCHITECTURE §17», «PROJECT_MEMORY, …») se refieren a la copia archivada.

| Área | Estado |
|---|---|
| Cámara y navegación de Murcia | migrada |
| Transición / warp | migrada |
| Intro y arranque | migrada |
| Escena de la Tierra | migrada |
| Interfaz y contenido (cabecera y menú, cursor, picking, vidrio, tipografías, datos de casos) | migrada |
| Formularios, consentimiento y legal | migrada |
| Contenido / CMS | migrada |
| Blog | migrada |
| Render y gráficos (ADR 001, 002, 008) | migrada |
| Build y presupuestos | migrada |
| Campus de servicios | migrada |
| Arquitectura y módulos | migrada |

Los documentos sustituidos por completo se mueven a [`archivo/`](archivo/), conservando su ruta relativa (`content/x.md` → `archivo/content/x.md`), y se actualizan los enlaces que apuntan a ellos.

## Decisiones

### Intro y arranque
- [Arranque sin dependencias](decisiones/intro/arranque-sin-dependencias.md): el chunk de arranque no importa nada y tiene presupuesto.
- [Carga real y disponibilidad](decisiones/intro/carga-real-y-disponibilidad.md): progreso visual, progreso medido y disponibilidad son tres cosas.
- [Plazo de carga](decisiones/intro/plazo-de-carga.md): el plazo solo puede fallar; las decoraciones no son fatales.
- [Ritmo del dibujo](decisiones/intro/ritmo-del-dibujo.md): segundos visibles, ritmo uniforme, dibujo en un worker.
- [Máquina de apertura](decisiones/intro/maquina-de-apertura.md): una sola apertura por página y única fuente de la fase; fases ordenadas, tres caminos de entrada, reloj propio sin gsap.
- [Trabajo por fase](decisiones/intro/trabajo-por-fase.md): qué trabajo se admite en cada fase, y la retención mientras vuela el h1.
- [Warp de la intro](decisiones/intro/warp-de-la-intro.md): las curvas del warp entre escenas; la marca 2D pasa a logo 3D en el corte; sin estrellas ni vuelta en el centro.
- [Nada interactivo hasta `site`](decisiones/intro/nada-interactivo-hasta-site.md): y el consentimiento es el último trazo.
- [Salto y visita que vuelve](decisiones/intro/salto-y-visita-que-vuelve.md): saltar la cola, espera silenciosa, movimiento reducido, depuración.

### Escena de la Tierra
- [Cámara de Earth](decisiones/earth/camara-de-earth.md): un escritor por fotograma, rig de foco, desplazamiento de la auditoría.
- [Banda de zoom de Earth](decisiones/earth/banda-de-zoom-de-earth.md): el extremo cercano por encima de los satélites; texturas fijadas.
- [Satélites](decisiones/earth/satelites.md): órbitas, modelo, tamaño, orientación, invitación.
- [Holograma de marca](decisiones/earth/holograma-de-marca.md): isotipo en reposo, logo al seleccionar, una sola luz.
- [Placas de marca](decisiones/earth/placas-de-marca.md): suelo dibujado que los logos reales mejoran; cada logo se pide al pasar por encima o al tocar su satélite.
- [Validación de marcas subidas](decisiones/earth/validacion-de-marcas-subidas.md): Studio en dos niveles y otra vez en el build.
- [Panel del caso](decisiones/earth/panel-del-caso.md): hoja inferior en móvil, acotada por el logo.
- [Cielo](decisiones/earth/cielo.md): fotografía en una malla; las imágenes y la exposición actuales son las buenas.
- [Pista de escena](decisiones/earth/pista-de-escena.md): la misma pista en los dos mundos.
- [Convenciones de render](decisiones/earth/convenciones-de-render.md): texturas horneadas, escala en el montaje, `colorspace_fragment`, KTX2; día y noche en AVIF en escritorio.

### Navegación entre mundos
- [Banda de zoom y commit](decisiones/navegacion/banda-de-zoom-y-commit.md): ambos mundos comparten banda; la rueda hace commit al final, el dedo con un pellizco nuevo desde el final; dos dedos solo son pellizco.
- [Mapa](decisiones/navegacion/mapa.md): «Mapa» en la cabecera de la portada sube a ver los ocho sitios con su nombre; la propia ciudad es el mapa, sin nada dibujado encima.

### Transición y warp
- [Ciclo de vida](decisiones/transicion/ciclo-de-vida.md): ambos mundos siempre montados; desactivar es congelar. Earth vuelve a la vista general.
- [Precarga de Murcia](decisiones/transicion/precarga-de-murcia.md): bytes durante la apertura, construcción y precalentado en `site`.
- [Corte bajo destello](decisiones/transicion/corte-bajo-destello.md): nada hace fundido cruzado; el corte cae bajo el pico del destello.
- [Warp](decisiones/transicion/warp.md): un progreso y tres curvas; cada mundo mueve su cámara; salir de Murcia es subir; la intro reproduce sus curvas.
- [Giro de Earth hacia España](decisiones/transicion/giro-de-earth-hacia-espana.md): fase fija después del commit.
- [Vacío](decisiones/transicion/vacio.md): pase de pantalla al salir de Murcia, nunca un aumento de FOV.
- [Música](decisiones/transicion/musica.md): la música hace fundido cruzado; la imagen no; desde el teclado solo arranca con Enter o Espacio; va en AAC o MP3, nunca en WebM.
- [Efectos de sonido](decisiones/transicion/efectos-de-sonido.md): un clip por momento, en el grafo de la música; un solo interruptor; lo que llega tarde se descarta.

### Murcia
- [La portada empieza en Murcia](decisiones/murcia/portada-en-murcia.md): la Murcia real, de noche y nevando; el universo queda apagado tras `HOME_SCENE` y el patinete tras `SCOOTER`; primer plano desde lejos y sin texto encima.
- [Pantalla de carga](decisiones/murcia/pantalla-de-carga.md): Murcia sin luz que se enciende por sus calles según el avance real, en un worker, y acaba en el primer fotograma de la ciudad; las imágenes se rehacen con un guion cuando cambia algo visto desde el aire.
- [Ciudad de datos reales](decisiones/murcia/ciudad-de-datos-reales.md): Catastro, OpenStreetMap y ortofoto del IGN, empaquetados por script; los monumentos, a mano sobre su planta; los créditos no se quitan.
- [Carga por etapas](decisiones/murcia/carga-por-etapas.md): la ciudad se abre con lo que sale en el primer plano y con el sombreador corto; el resto entra detrás con `finish()`; los datos por columnas y con sello; lo que se le ahorra a un móvil; `?medir`.
- [Fluidez en cualquier equipo](decisiones/murcia/fluidez-en-cualquier-equipo.md): solo se dibuja lo que se ve, tres niveles de equipo, sombreadores de dos en dos y el Romea montado antes de que lo pidan.
- [Entrar sin esperar](decisiones/murcia/entrar-sin-esperar.md): lo que se visita se talla fino durante la carga; Romea y campanario se preparan al abrir la ciudad; el teatro se abre antes de estar entero y, si hace falta, se espera en el vestíbulo.
- [Piedra maciza y calada](decisiones/murcia/piedra-maciza-y-calada.md): los monumentos separan la piedra de las rejas, porque un solo `discard` hace dibujar también lo tapado; versión corta del sombreador para lejos.
- [Cada fachada, la suya](decisiones/murcia/fachadas-del-catastro.md): una ficha por edificio leída de las fotos del Catastro; las fotos no se guardan; el sombreador y los balcones leen los mismos bytes.
- [Murcia desde el aire](decisiones/murcia/murcia-desde-el-aire.md): la primera vista se gira, se acerca y se recorre con la mano; horizonte real; la calle se descarga sólo al bajar a ella.
- [Tres edificios que se abren](decisiones/murcia/tres-edificios-que-se-abren.md): casos en la plaza de toros, servicios en el escenario del Romea y blog en las Torres Fuertes; un contrato común y descarga al pulsar.
- [Rótulos y relojes](decisiones/murcia/rotulos-y-relojes.md): una palabra sobre cada edificio que se abre, del color de sus focos y siempre entera; los relojes de la Catedral y del Ayuntamiento dan la hora de Murcia.
- [Detalles con nombre propio](decisiones/murcia/detalles-con-nombre-propio.md): la oficina de Vértigo en la avenida de la Libertad, copiada de una foto; qué es real y qué inventado; solo en la ciudad 3D.
- [El campanario que se toca](decisiones/murcia/campanario-que-se-toca.md): se entra pulsando las campanas de la Catedral; las veinte reales, con su péndulo y sus tonos calculados; por los vanos se ve la ciudad; no es una sección.
- [Uno se monta en la noria](decisiones/murcia/noria-en-primera-persona.md): se pulsa la noria y una cabina baja a buscarte; vuelta de 50 s mirando alrededor; mide 58 m, el doble que la real, a propósito; la noria fina solo existe mientras hay alguien; solo en Navidad y sin sonido.
- [Una barca por el Segura](decisiones/murcia/barca-por-el-segura.md): se pulsa la sardina y se va al timón por el río, del azud a las cañas; arrastrar mira, el timón lleva, la marcha se queda puesta y sin tocar nada va sola; en los finales, unas boyas y dar la vuelta; el agua, las orillas y los puentes por debajo solo existen a bordo.
- [El Cristo de Monteagudo, de cerca](decisiones/murcia/cristo-de-monteagudo-de-cerca.md): se pulsa en el horizonte y se vuela hasta tenerlo delante, con su tamaño real, su castillo y la huerta de noche; se le da la vuelta y se acerca hasta los desconchones; el teatro (`lookout.ts`) es común a los primeros planos.
- [El helicóptero del Reina Sofía](decisiones/murcia/helicoptero-del-reina-sofia.md): se pulsa el hospital y se vuela sobre la ciudad desde la cabina, con el mismo manejo que la barca más subir y bajar; solo, da un paseo y vuelve a posarse; una rejilla de tejados no lo deja bajar hasta ninguno.
- [Pose de reposo](decisiones/murcia/pose-de-reposo.md): todos los hitos en plano al aterrizar.
- [Modelo de entrada](decisiones/murcia/modelo-de-entrada.md): un puntero mueve giro y avance; el mundo sigue al dedo; ganancia e inercia propias para el dedo.
- [Sensación de cámara](decisiones/murcia/sensacion-de-camara.md): muelles que aterrizan, zoom críticamente amortiguado, inclinación hacia el cursor.
- [Límites de la cámara](decisiones/murcia/limites-de-camara.md): solo se limita el objetivo, al anillo A2; `check:footprint` es la garantía.
- [Brújula](decisiones/murcia/brujula.md): rumbos en el suelo, blanca, sobre la cabecera, no es un control.
- [Edificios interactivos](decisiones/murcia/edificios-interactivos.md): tinte de hover y tres puntos de interés siempre visibles, con su nombre al llegar y en hover.
- [Fuegos de año nuevo](decisiones/murcia/fuegos-de-ano-nuevo.md): escriben FELIZ 2027 hasta el 7 de enero; una sola llamada; la cámara levanta la vista solo si nadie tiene la ciudad en la mano.
- [Cielo de Murcia](decisiones/murcia/cielo-de-murcia.md): una cúpula siempre puesta, de la neblina a la noche con estrellas; no es CSS ni `scene.background`; el horizonte sigue a la niebla también cuando cambia, y el pulso de Conócenos va en un velo propio.
- [Tráfico](decisiones/murcia/trafico.md): coches y barcos en rutas de un solo sentido dibujadas en Blender, que aparecen y desaparecen más allá de la niebla; velocidad constante por tipo; un `InstancedMesh` por modelo; la mitad en un dispositivo modesto; se oscurece con la ciudad en Conócenos.
- [Sección Conócenos](decisiones/murcia/seccion-conocenos.md): tres paradas desde la torre con la reclamación `'about'`; la primera es la pantalla, que escribe cinco frases, sin placa; la segunda, la ciudad de noche, que llega con un anillo desde la torre, con el isotipo escrito en 3D en el aire sobre ella; la tercera, el cielo, que se revela con un pulso desde el isotipo encendido de la azotea; se avanza como en Servicios, con las flechas de paso bajo el texto, deslizando en horizontal o con ←/→; cada marca tiene su satélite en carriles fijos, con la placa y el nombre siempre a la vista; «Ver sus casos» hace el warp desde el cielo; se entra y se recorre también con el teclado, y las cinco frases están en el DOM; el cielo, el pulso y el dibujo del isotipo no respetan el movimiento reducido, a propósito.

### Campus de servicios
- [Modelo y recorrido](decisiones/campus/modelo-y-recorrido.md): el campus es la sección de servicios; anillo sin fin, se entra por el lago, los edificios, el atajo o el teclado, y se sale desde cualquier parada.
- [Cámara propia](decisiones/campus/camara-propia.md): el campus vuela su cámara con la reclamación `'campus'` y la devuelve con `adoptFromCamera` a la pose de entrada.
- [Figuras que argumentan](decisiones/campus/figuras-que-argumentan.md): símbolo y figura esquemáticos, elegidos por el editor; sin figura es un hueco; no hay leyenda.
- [Contenido y composición](decisiones/campus/contenido-y-composicion.md): textos, colores, formas y orden vienen de Sanity; el dibujo, el enlace con el GLB y la interfaz son código; el documento entra entero o no entra.
- [Placa y hoja](decisiones/campus/placa-y-hoja.md): placa al lado y acotada en escritorio; hoja de dos paradas en el móvil, con una parada compacta que no achica las partículas; acciones opcionales para Conócenos.
- [Tira LED](decisiones/campus/tira-led.md): el motor de la torre, una frase en código repetida `REPEATS` veces y deslizada, nunca con el paso apretado.
- [Partículas y movimiento reducido](decisiones/campus/particulas-y-movimiento-reducido.md): un campo que sale del lago; con movimiento reducido se queda quieto pero sigue formando cada figura.
- [Aspecto del campus](decisiones/campus/aspecto-del-campus.md): el agua del río en el lago; luz horneada; la paleta solo para una exportación sin hornear.

### Contenido y CMS
- [Generado en build](decisiones/contenido/generado-en-build.md): el navegador nunca llama al CMS; emisión determinista y transaccional.
- [Fallo estricto y fuentes](decisiones/contenido/fallo-estricto-y-fuentes.md): producción nombra su fuente; el seed está en retirada; el sello de versión alimenta «Estado de la web».
- [Sanity y la proyección GROQ](decisiones/contenido/sanity-y-proyeccion-groq.md): una consulta por colección a la API en vivo; la proyección es el contrato.
- [Texto estructurado](decisiones/contenido/texto-estructurado.md): Portable Text tipado; lo desconocido falla, salvo el bloque vacío.
- [Medios replicados](decisiones/contenido/medios-replicados.md): lo que se dibuja se copia al despliegue; el blog se queda en la CDN.
- [Qué decide el editor](decisiones/contenido/que-decide-el-editor.md): todo lo que pasa por Sanity, también lo visual; nunca código.
- [Límites editoriales](decisiones/contenido/limites-editoriales.md): cada límite se escribe una vez; el Studio avisa antes y el build garantiza.
- [Pantalla de la torre](decisiones/contenido/pantalla-de-la-torre.md): singleton con plantilla de huecos y límites medidos.
- [Vista previa del Studio](decisiones/contenido/vista-previa-del-studio.md): reutiliza los componentes y el CSS del sitio; obliga a redesplegar el Studio; check pendiente.

### Formularios
- [Backend de los formularios](decisiones/formularios/backend-de-formularios.md): dos funciones del mismo origen; éxito solo si se entrega; sin clave en producción, error.
- [Diálogo de contacto, teléfonos y ©](decisiones/formularios/dialogo-de-contacto.md): el pie lleva solo el ©; teléfonos y reserva en el diálogo; enlaces legales en la auditoría; el formulario se carga por intención, fuera de `/`.
- [Contacto es una carta](decisiones/formularios/la-carta.md): el único formulario de la web nueva; se escribe con tinta junto a la ventana, el sello cae solo cuando el servidor confirma y un fallo la devuelve intacta.
- [Campos del formulario de auditoría](decisiones/formularios/campos-del-formulario-de-auditoria.md): servicio y datos de contacto; no pregunta por facturación ni presupuesto.

### Privacidad
- [Consentimiento](decisiones/privacidad/consentimiento.md): un registro versionado en `localStorage`, dos categorías, borradores en el panel, botón de información tras elegir.
- [Analítica](decisiones/privacidad/analitica.md): Vercel y GA4 a petición del cliente, solo en producción y tras consentir; retirada completa.
- [Textos legales](decisiones/privacidad/textos-legales.md): paneles, tres documentos fijos en código, fuera del JS inicial; casilla de consentimiento pendiente.
- [Cabeceras de seguridad y CSP](decisiones/privacidad/cabeceras-y-csp.md): CSP aplicada, su porqué en `vercelConfig.test.ts`, `'unsafe-eval'` solo por KTX2, escaneo de secretos.

### Blog
- [El blog es un segundo documento](decisiones/blog/segundo-documento.md): `/blog` tiene su propio HTML, en frío no carga el 3D y `/` no precarga su chunk.
- [Escena congelada](decisiones/blog/escena-congelada.md): con el blog abierto, `frameloop="never"` y `visibility: hidden`, nunca `display: none`.
- [Historial y salida](decisiones/blog/historial-y-salida.md): el anfitrión decide la salida; volver al índice deshace el historial, no empuja.
- [Cabeceras prerenderizadas](decisiones/blog/cabeceras-prerenderizadas.md): un documento por entrada con la cabecera SEO, no el cuerpo; sin JavaScript, un aviso con los enlaces al blog; la transformación falla cerrada.
- [Marca 3D en la cabecera](decisiones/blog/marca-3d-en-la-cabecera.md): el SVG primero, el 3D diferido; un segundo renderer fuera de la escena.
- [Entrada por la pantalla](decisiones/blog/entrada-por-la-pantalla.md): pantalla sobre `edificio-blog`, la aproximación es la transición y la vuelta es el mismo vuelo.
- [Captura de la página](decisiones/blog/captura-de-la-pagina.md): captura del blog construido o placa neutra; navegador confinado, sin sandbox solo en Vercel.

### Interfaz
- [El sitio está en español](decisiones/interfaz/idioma-del-sitio.md): todo texto visible en español, `lang="es"` en los tres documentos; solo el overlay de depuración queda fuera.
- [Cabecera única](decisiones/interfaz/cabecera-unica.md): una sola cabecera con portales; la línea medida coloca el logo; barra negra en el blog.
- [Menú del móvil](decisiones/interfaz/menu-movil.md): la vista se pliega como una tarjeta y descubre el menú; el mismo en la escena y en el blog.
- [Blog y Servicios](decisiones/interfaz/atajos-blog-y-servicios.md): dos atajos junto a las puertas, que hacen el recorrido; Blog es además un enlace real que conserva el vuelo; esperan a que la ciudad esté lista; no van en la cabecera del blog.
- [Vidrio ahumado](decisiones/interfaz/vidrio-ahumado.md): un material en tres densidades, tokens en `siteHeader.css` y una sola barra de scroll.
- [Uso del azul](decisiones/interfaz/uso-del-azul.md): un solo azul en cuatro sitios; el azul fuera de la lista y los literales quedan pendientes.
- [Campos como líneas](decisiones/interfaz/campos-como-lineas.md): campos de línea fina; el rojo solo con un valor erróneo; desplegable de vidrio progresivo.
- [Tipografías](decisiones/interfaz/tipografias.md): General Sans y Gambetta en dos papeles, con nombres privados y declaradas una vez; Switzer ya no se declara ni se publica.
- [Pila de capas](decisiones/interfaz/pila-de-capas.md): la lista está en `styles.css`; reglas de orden que no se invierten; la capa del h1 de la portada.
- [Cursor propio](decisiones/interfaz/cursor-propio.md): montado una vez; cada fuente pide su estado al árbitro de su experiencia; cede el sitio al puntero del sistema con colores forzados o más contraste.
- [Glifos del cursor](decisiones/interfaz/glifos-del-cursor.md): path data incrustado, blanco con borde negro, `nonzero`.
- [Picking por coordenadas](decisiones/interfaz/picking-por-coordenadas.md): coordenadas del propio evento, dos tolerancias por tipo de puntero, detección por capacidad; los casos de la Tierra tienen además una lista en el DOM para el teclado y el lector.
- [Gráficas del caso](decisiones/interfaz/graficas-del-caso.md): SVG a mano en cuatro tipos; color de marca solo en las marcas; gráfica opcional.

### Render y gráficos
- [Un renderer para la escena](decisiones/render/un-renderer-para-la-escena.md): un canvas, un renderer y un bucle de R3F; solo el pipeline dibuja; regla de los rAF; excepciones: precalentado fuera de pantalla y marca del blog.
- [Escenas separadas](decisiones/render/escenas-separadas.md): Earth y Murcia con su escena y su cámara; el logo lleva una tercera; la transición cambia qué escena se dibuja.
- [El pipeline dibuja un contrato](decisiones/render/el-pipeline-dibuja-un-contrato.md): `graphics/` no conoce experiencias; tres rutas elegidas por `SceneCanvas`; Earth se queda en la escena por defecto de R3F.
- [Configuración del renderer](decisiones/render/configuracion-del-renderer.md): todo en el `<Canvas>`; mismo límite de `dpr` también en móviles; `alpha: false` y su color de limpieza; WebGL 2.
- [Fallos de WebGL](decisiones/render/fallos-de-webgl.md): sin WebGL 2 no se evalúa la escena y queda una página con contacto, auditoría y blog; la pérdida de contexto se declara y no se restaura.
- [Decodificadores compartidos](decisiones/render/decodificadores-compartidos.md): un Draco y un KTX2 con contador, que se sueltan al terminar la carga.

### Build y presupuestos
- [JS inicial de la portada](decisiones/build/js-inicial-de-la-portada.md): la puerta es todo el JS inicial de `/`, en bytes y peticiones, y no se sube; los techos por chunk y el del worker del dibujo son secundarios.
- [Precarga de la portada](decisiones/build/precarga-de-la-portada.md): `/` precarga todos los chunks salvo los que se abren por intención, y cada exclusión tiene su guarda.
- [three en su chunk](decisiones/build/three-en-su-chunk.md): three va aparte y solo se alcanza con un import dinámico.
- [Catálogo de three](decisiones/build/catalogo-de-three.md): R3F registra solo las clases de three que usa la app.
- [Depuración fuera de producción](decisiones/build/depuracion-fuera-de-produccion.md): las herramientas de depuración no llegan al bundle de producción.
- [Puerta de despliegue](decisiones/build/puerta-de-despliegue.md): `npm run build` es la puerta: checks, build, vista previa del blog y verificación de la salida.
- [Niveles de prueba](decisiones/build/niveles-de-prueba.md): unitarios, harnesses y e2e local; qué va en cada uno.
- [Producción y preview](decisiones/build/produccion-y-preview.md): los separa un solo valor, leído solo del entorno del proceso.
- [Salida verificada](decisiones/build/salida-verificada.md): la salida se revisa antes de publicarse.
- [Despliegue en Vercel](decisiones/build/despliegue-en-vercel.md): qué ejecuta Vercel, qué necesita del proyecto y cómo se cachea cada ruta.
- [Recursos publicados](decisiones/build/recursos-publicados.md): en `public/` solo está lo vigente, y lo que cambia cambia de nombre.
- [Entrega de la ciudad](decisiones/build/entrega-de-la-ciudad.md): un GLB y su carpeta de lightmaps con la misma versión; desde v9, ventanas y pretiles de tejado heredan la luz de su soporte; el móvil carga los atlas a 512 y el escritorio a 1024; presupuesto de lightmaps por perfil.
- [Contrato del GLB](decisiones/build/contrato-del-glb.md): el GLB se comprueba leyendo su JSON; el build exige la parte de nombres y el check completo aún no va en la cadena.
- [Compresión y decodificadores](decisiones/build/compresion-y-decodificadores.md): Draco y KTX2, con los decodificadores de three.

### Arquitectura y módulos
- [Capas y dependencias](decisiones/arquitectura/capas-y-dependencias.md): aplicación → experiencias → infraestructura; Earth y Murcia no se conocen; `src/content/` es hoja; la lista de reglas es `checks/architecture.ts`.
- [Frontera de cada experiencia](decisiones/arquitectura/frontera-de-cada-experiencia.md): `App` orquesta; una pieza por mundo; Earth es un árbol de R3F y Murcia una clase, a propósito; la intención sale por callbacks.
- [Estado por fotograma](decisiones/arquitectura/estado-por-fotograma.md): lo que cambia por fotograma vive en objetos mutables con dueño; los lectores reciben vistas de solo lectura.
- [Movimiento del documento](decisiones/arquitectura/movimiento-del-documento.md): `prefers-reduced-motion` se lee una vez por documento, en el arranque o en la entrada.
- [Pestaña oculta](decisiones/arquitectura/pestana-oculta.md): los relojes de la escena solo avanzan con fotogramas; el delta está acotado; lo que mide tiempo de reloj o suena escucha la visibilidad.
- [Modelo de errores](decisiones/arquitectura/modelo-de-errores.md): fatal del sitio, ciudad que no se ofrece, adorno que se pierde con aviso; los invariantes lanzan.
- [Pantallas compartidas](decisiones/arquitectura/pantallas-compartidas.md): torre y campus comparten `screenPlayer` y `screenMesh`; cada adaptador pone su política; se cambia de lista, no de documento.

## Trampas

- [Cámara y navegación de Murcia](trampas/murcia-camara.md)
- [Transición y warp](trampas/transicion.md)
- [Intro y arranque](trampas/intro.md)
- [Escena de la Tierra](trampas/earth.md)
- [Contenido y CMS](trampas/contenido.md)
- [Formularios, consentimiento, analítica y legal](trampas/formularios-y-privacidad.md)
- [Blog](trampas/blog.md)
- [Interfaz](trampas/interfaz.md)
- [Render y gráficos](trampas/render.md)
- [Build y presupuestos](trampas/build.md)
- [Campus de servicios](trampas/campus.md)
- [Arquitectura y módulos](trampas/arquitectura.md)

## Contratos

- [Campos de Sanity](content/sanity-field-contract.md)
- [Medios de Sanity](content/sanity-media-contract.md)
- [Exportación desde Blender](murcia/blender-export-contract.md)
- [Especificación de logos para el cliente](earth/logo-spec.md)

## Registros y auditorías

- [Entrega de la ciudad v5.2-r1](murcia/lightmaps-v5.2-r1-integration.md): registro de la entrega r1, en inglés; sus cifras son las de esa entrega, no las del código. Ya no es la vigente: desde el 2026-11-23 es v9, cuyas cifras están en [Entrega de la ciudad](decisiones/build/entrega-de-la-ciudad.md) y cuya cadena está fuera del repositorio, con su `LEEME.md`.
- [Entrega de la ciudad v5.2-r5](murcia/lightmaps-v5.2-r5-integration.md): GLB recuantizado e instancias compactas sobre los lightmaps de r4; en inglés. Los registros de r2 a r4 siguen en la misma carpeta.
- [Peso del proyecto, 2026-11-18](audits/reports/project-resource-budget-2026-11-18.md): la visita completa pasa de 12,44 a 9,83 MB. Recoge qué se aplicó, qué se midió y se descartó, y lo que queda abierto (música, lightmaps de fondo, geometría de Blender).
- [Peso en transferencia, 2026-11-23](audits/reports/project-transfer-2026-11-23.md): la visita completa de escritorio pasa de 7,78 a 6,33 MB en transferencia (estimado en Vercel), con v9, el AVIF de la Tierra en escritorio, los logos bajo demanda, el satélite simplificado y sin Switzer. Desde este informe la cifra es la transferencia, no «resources». Queda abierta la música de Murcia.
- [Peso de la Tierra hacia 5 MB, 2026-11-18](audits/reports/project-resource-budget-earth-2026-11-18.md): análisis sin aplicar de la experiencia de la Tierra. La mitad de la visita sin viajar es la precarga de Murcia; el mayor ahorro propio es pasar las texturas a AVIF, a cambio de memoria de GPU. Lista las decisiones pendientes. El 2026-11-23 se aplicaron el AVIF en escritorio, los logos bajo demanda, el satélite simplificado y las nubes del móvil.
- [Murcia hacia un proyecto de menos de 5 MB](audits/reports/murcia-weight-toward-5mb-2026-11-18.md): análisis del 2026-11-18 sobre la entrega r5. Mide dónde se van los bytes de Murcia (ventanas, `CITY_*`, UV de lightmap, atlas) y ordena las oportunidades por riesgo: unos −0,84 MB sin cambio visible, y Murcia en 2,0–2,8 MB con cambios de formato y rehorneado. Murcia sola no lleva el proyecto a 5 MB. Nada está aplicado.
- [Murcia v8: cómo se exportan pretiles, ventanas y props de tejado](audits/reports/murcia-v8-export-pipeline-2026-11-20.md): análisis del 2026-11-20 sobre la entrega v8 sin commit. Los errores vienen de meter en atlas de lightmap piezas más pequeñas que un téxel; `Ventana-003` sigue leyendo negro. Propone luz factorizada por vértice para ventanas y props, luz por vértice para pretiles y separar `CITY_B/C` por tamaño de pieza: unos −0,7 MB estimados. Nada está aplicado.
- [Murcia: alternativas a cómo se envían la luz y la geometría](audits/reports/murcia-light-and-geometry-alternatives-2026-11-20.md): análisis del 2026-11-20 sobre v8 con el arreglo de ventanas, sin medir nada nuevo. Cuestiona que cada pieza necesite isla propia, que la UV1 haya que enviarla y que la luz haya que enviarla. Propone herencia de luz del soporte, ventanas como shader, UV cenital implícita y luz calculada en el cliente: Murcia en unos 2,5–3 MB estimados. La herencia de luz se aplicó en v9 el 2026-11-23, con las ventanas en geometría; lo demás no.
- [Tierra: alternativas a cómo se preparan los assets y se dibuja la escena](audits/reports/earth-scene-pipeline-alternatives-2026-11-20.md): análisis del 2026-11-20 sin medir nada nuevo, complementario al de peso del 2026-11-18. Busca memoria de GPU, coste de dibujo y CPU, no bytes. Señala que la Tierra no tiene cadena reproducible, que el satélite no sigue el criterio de Murcia (90 llamadas de dibujo), que en iPad la memoria se va en los targets del postproceso y el cielo y no en los mapas, y que el bloom corre en reposo a resolución completa. El 2026-11-23 se aplicó el satélite simplificado; lo demás no.
- [Peso de la ciudad y lightmaps de Murcia](audits/reports/murcia-asset-weight-and-lightmaps-2026-11-17.md): análisis del 2026-11-17 sobre la entrega v5.2-r1. Explica el corte del suelo junto al río y dónde se pueden bajar MB del GLB y de los atlas. Nada de lo que propone está aplicado; es un informe y sus cifras son las de ese día.
- [Accesibilidad, 2026-11-18](audits/reports/accessibility-wcag-2026-11-18.md): primera auditoría WCAG 2.2 AA, con teclado, árbol de accesibilidad, axe y Lighthouse sobre la build de producción. No cumple: los casos de la Tierra y Conócenos no tienen camino de teclado ni de lector, sin WebGL no queda nada, los diálogos dejan escapar el foco y en colores forzados los campos pierden el foco. Lighthouse da 100 a `/` igualmente. Lista las decisiones vigentes que chocan con WCAG. El 2026-11-23 se aplicaron los hallazgos críticos y altos y casi todos los medios; quedan la pausa de animaciones (T4, M7, V10), T3, M9, F7, V8, F10 y los bajos.
- [Auditorías](audits/README.md): guías reutilizables (`audits/*.md`) e informes fechados (`audits/reports/`). Los informes son historia: sus hallazgos no se reescriben y los informes no se borran, y dan como abiertos problemas ya resueltos. `check:audit` vigila solo los informes. La última auditoría de seguridad es del 2026-09-02 y no cubre GA, Speed Insights ni las funciones de los formularios.
