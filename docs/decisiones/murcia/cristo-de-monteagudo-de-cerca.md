# El Cristo de Monteagudo, de cerca

**Estado:** vigente · **Desde:** 25 de diciembre de 2026

## Decisión

1. **Se pulsa el Cristo en el horizonte y la cámara vuela hasta quedar delante de él** (`Door` en `venues/christDoor.ts` sobre `venues/horizonDoor.ts`, que comparte con la Fuensanta; `openChrist` en `venues/christ.ts`). No es una sección: ni menú, ni rótulo, ni panel. Al pasar el ratón suben los haces de sus focos; cada 10,5 s lo insinúa él solo. El blanco mide al menos 52 px con el dedo, y no responde si lo tapa un edificio. El botón de teclado sale de la tabla de `doors.ts`.
2. **De cerca es otro modelo, con su tamaño real.** El de la ciudad (`monteagudo.ts`) está a 2,2 veces y pensado para verse a cuatro kilómetros. El cambio no se nota: a 2,2 veces su tamaño se ve desde 2,2 veces más lejos, y en el instante del relevo cada punto está en el mismo sitio de la imagen (`toOwn` y `toCity`, con prueba). Por eso el relevo se hace en pleno vuelo: la última imagen de la ciudad se queda encima, crece al mismo ritmo que lo que se tiene delante y se funde en 0,6 s (`lookoutVeil.ts`). La nieve solo pasa por los lados.
   **Es un solo vuelo, sin paradas:** la puerta de lo que está en el horizonte no se pisa, se pasa (`drift` en `Gate`). Si al pasarla aún no ha llegado todo, se sigue avanzando despacio, sin cortina de espera.
3. **La mano da la vuelta y se acerca, con límites** (`christPlan.ts`): de 78 m, con el cerro entero, a 5,6 m, con la cara y los desconchones. Se puede dar la vuelta completa. De lado y de cerca la cámara se sube por encima de los brazos, que miden 10 m de punta a punta. Rueda, pellizco, flechas y las teclas más y menos; una pulsación acerca o aleja.
4. **El teatro es común a los primeros planos** (`lookout.ts`, `lookoutAir.ts`, `lookoutVeil.ts`, `vantage.ts`): vuelo, relevo, cielo y sierras de la propia ciudad, Murcia encendida a lo lejos con sus farolas reales, nieve que cruza los focos y vuelta atrás.
5. **La escultura viene hecha y lo pequeño viene en dos imágenes**: cuánto se inclina la piedra en cada punto y cuánta luz de sus focos y cuánto cielo le llegan. La vejez se calcula al pintar: juntas de cada tongada, óxido que sale por los pliegues, líquenes en lo alto, suciedad en los huecos y desconchones; y la nieve de hoy donde puede posarse. El grano del yeso, el ladrillo, la nieve y las manchas salen de las fotos de superficies que la ciudad ya tiene en la tarjeta (`venues/weathered.ts`): no se baja nada más.
   **La roca está partida en bloques** a lo largo de tres familias de diaclasas inclinadas (`block` en `venues/christGroundShader.ts`), calculadas en las tres dimensiones. Lo que se lee de una textura se reparte entre las tres caras (`round3`) y nunca se elige una: en la frontera entre dos salían rayas negras de puntos. Lo que mide menos de un píxel o dos no hace relieve.
6. **Nada de esto entra en la apertura.** La puerta va en `afterwards.ts`; la figura, el castillo y la huerta se piden al pulsar.
7. **Con el movimiento reducido no se vuela**: fundido de nieve a la ida y a la vuelta.
8. **La hora la manda el cielo de la ciudad** (`uSkyLight`): de día aclara la piedra, la roca, la huerta y los copos, y los focos, las farolas y Murcia encendida se van apagando con él (`lampsOn` en `lookoutAir.ts`). No hay ninguna luz de noche escrita aparte.

## Por qué

- Raúl pidió «que si pulsas el cristo de monteagudo salga un primer plano mega realista».
- Una sola piel, y no piezas metidas unas en otras: con luz rasante desde abajo, cada cruce de piezas se veía como un corte.
- La luz principal le entra por su izquierda (`FAR_LAMPS`). Con los cuatro focos de la cornisa solos salía quemado por abajo y con la cara plana; de lado se lee cada pliegue. Es una licencia, la luz que pondría un fotógrafo: donde está ese foco no hay muro del castillo en el que apoyarlo.
- La luz viene calculada: las sombras de los pliegues, de las mangas y de la barba son lo que hace que parezca piedra, y calcularlas en cada imagen costaba la fluidez.

## Qué es real y qué supuesto

- **Escrito en fuentes:** 14 m de figura con la bola en la que se apoya, 20 de pedestal, 1951, Nicolás Martínez Ramón.
- **Contado en fotos** (unas 25: Commons, prensa, una denuncia de conservación hecha con dron, vídeos de dron): postura, cabeza baja, pelo con raya en medio y un rizo suelto delante del hombro derecho, barba partida en dos, corazón con corona de espinas y llama, manto en dos bandas por el hombro izquierdo y en rollo por el derecho, mangas en abanico, manos casi cerradas con la palma adelante; potencias de chapa negra (tres grandes, dos menores y tres detrás) con su pararrayos; bola, losa, cornisa, relieve de la Virgen con el Niño y nimbo de concha, hornacina con dovelas, dados de ladrillo con ventana; focos en brazos de hierro y tres cables alrededor.
- **Supuesto por proporción de esas fotos:** todas las medidas que no son los 14 y los 20 metros, la potencia de los focos y lo que se ve por detrás del pedestal. De las potencias se ven el número, el largo, el ancho y el borde dentado; que cada una sea un manojo de cinco o tres hojas plegadas es la lectura de ese borde. En las fotos salen negras: aquí la chapa coge un brillo de los focos para que de noche se lea que es metal.
- **Cambiado a sabiendas:** la mano derecha está rota y enseña los hierros; aquí está entera, con el mismo desgaste que la otra. No se ponen las pintadas de la bola y la cornisa.
- Las fotos solo se han mirado. Ninguna está en el proyecto ni se ha usado de textura.

## Cómo se rehace

La figura se esculpe fuera del proyecto (`webvertigo-datos/taller/puertas/primeros-planos/`, con su `CUADERNO.md`): cabeza y manos de MakeHuman (CC0), paños, pelo y relieve por código, todo fundido en una piel con Blender. La luz de cada foco, con sus sombras, y la suciedad de los huecos se calculan aparte (`focos.py`, `hueco.py`) y `mapas.py` las pasa a la malla ligera: en las paredes finas, como las mangas, solo valen los puntos que miran al mismo lado. `scripts/murcia-forms/pack.py` la empaqueta en `public/city/christ*` y dice los bytes de cada fichero, que son el sello con el que se pide (`FILES` en `christ.ts`).

## Se ha roto si…

- Falla `venues/vantage.test.ts`, `venues/lookout.test.ts`, `venues/christPlan.test.ts`, `venues/christGround.test.ts`, `venues/christDoor.test.ts` o `venues/formPack.test.ts`. Avisan también si un fichero de `public/city/christ*` cambia sin cambiar su sello.
- Al llegar, el Cristo pega un salto o se ven dos; o la imagen se queda blanca o quieta en algún momento del vuelo. Lo primero que hubo, dos vuelos con una parada en medio y un fogonazo de nieve, Raúl lo vio en su teléfono como un teletransporte.
- Al acercarse, el monte y sus casas acaban en una línea recta a los lados. El llano se pinta en un anillo alrededor del ojo, y lo que lo tapa (`SEAL_VERTEX`) tiene que tener esa misma hondura mirando de lado, no la de un plano: con la de un plano, a más de 13° del centro el llano pasaba delante. Lo vigila `monteagudo.test.ts`.
- Se cambia `SCALE`, `FACING` o la peña en `monteagudo.ts` sin mirar esto: el suelo de cerca reutiliza la peña de lejos por su grupo.
