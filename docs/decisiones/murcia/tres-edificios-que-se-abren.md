# Tres edificios que se abren

**Estado:** vigente · **Desde:** diciembre de 2026

## Decisión

El contenido de la agencia vive dentro de tres edificios de Murcia, y se entra pulsándolos desde el aire o desde la cabecera:

| Edificio | Contenido | Fichero |
| --- | --- | --- |
| Plaza de toros | Casos de éxito | `venues/arena.ts` |
| Teatro Romea, por dentro, en el escenario | Servicios | `venues/theatre.ts` |
| Torres Fuertes | Blog | `venues/towers.ts` |

- **Un contrato para los tres** (`venues/venue.ts`). `visits.ts` lleva la cámara hasta la puerta, cede el control y lo recupera al salir. Un edificio no sabe nada de los otros ni de la página.
- **Cada uno se descarga al pulsarlo**, mientras la cámara vuela.
- **Se sabe dónde pulsar sin leer nada:** focos de estreno sobre los tres (`beacons.ts`), que crecen al pasar el puntero.
- **El contenido sale de donde siempre** (casos, servicios y blog generados). La página lo lee además en voz alta en una región `aria-live`, porque dentro del lienzo no lo ve un lector de pantalla.
- **Tres cifras puestas a mano, de momento** (`src/home/clientFigures.ts`): Gesa +105% de crecimiento en IA, PcComponentes +450% en leads y Locking +70% en leads cualificados. Las dio Raúl y son las mismas de `/seo/murcia/`. Solo se usan si el caso no tiene ninguna en el gestor; al rellenarlas allí, estas dejan de contar.
- **En el escenario, lo más grande es el nombre del servicio** (Raúl, 25-12-2026): GEO, SEO y Diseño web. La frase que vende va debajo, más pequeña (`claim` en `src/home/acts.ts`), y el párrafo solo sale donde cabe: en un teléfono de pie chocaba con la cabecera. En GEO salen tres clientes: Gesa, PentestingTeam y Fiscalisy. Las cifras de los dos últimos son de SEO y GEO juntos, y el texto no las atribuye solo a la IA.
- **Sin ciudad, sin edificios:** si no hay WebGL, la cabecera abre los paneles de texto y la ruta del blog.

## Por qué

Lo pidió Raúl edificio por edificio. Que la ciudad sea el menú evita ponerle texto encima, que es lo que rechazó.

## Qué se descartó

- Servicios en un cartel delante de la fachada del Romea: tienen que salir en el escenario, con la sala recreada como es.
- Los tres interiores cargados desde el principio: la portada tiene que abrir igual de rápido aunque no se entre en ninguno.

## Se ha roto si…

- Al salir de un edificio la cámara no vuelve al aire, o Escape no sale.
- Las flechas esperan a que termine una animación.
- Entrar y salir varias veces va dejando memoria ocupada.

## Afecta a

`src/city/venues/`, `src/city/createCity.ts`, `src/home/MurciaHome.tsx`, `src/home/useAirControls.ts`.
