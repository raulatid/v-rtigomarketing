/**
 * The pictures the home loads behind: the city's first frame, once with every light on (`poster`), once with the
 * town's power cut (`dusk`), and when each point of it comes on and how far away it is (`dusk-map`). Taken by
 * `scripts/murcia-city/plates.js`. Read here, by the worker and by `vite.config.ts`, which writes them into the head.
 */
export const SHAPES = {
  wide: { media: '(orientation: landscape)', tail: '', aspect: 2304 / 960, fov: 46, lookAt: 40, horizon: 0.21 },
  tall: { media: '(orientation: portrait)', tail: '-narrow', aspect: 1180 / 1576, fov: 62, lookAt: 28, horizon: 0.3 },
} as const
export type Shape = keyof typeof SHAPES

export const plate = (name: 'poster' | 'dusk' | 'dusk-map', shape: Shape): string => `/city/${name}${SHAPES[shape].tail}.webp`

const STILL = '(prefers-reduced-motion: reduce)', MOVING = '(prefers-reduced-motion: no-preference)'
const shapes = Object.keys(SHAPES) as Shape[]

/** What the browser is told to fetch before it has read any script. Whoever wants no motion never sees the dark town, nor downloads it. */
export function platePreloads(): string {
  const link = (media: string, href: string, high: boolean): string =>
    `    <link rel="preload" as="image"${high ? ' fetchpriority="high"' : ''} media="${media}" href="${href}" />\n`
  return shapes.map((shape) => {
    const { media } = SHAPES[shape]
    return link(`${media} and ${MOVING}`, plate('dusk', shape), true) + link(`${media} and ${MOVING}`, plate('poster', shape), false)
      + link(`${media} and ${STILL}`, plate('poster', shape), true)
  }).join('')
}

/**
 * The same rules paint the page before React (`home-first`) and after it, so the picture does not move when one takes
 * over from the other. Inline in the head: the style sheet comes with the script.
 */
export function plateStyle(): string {
  const at = (selector: string, name: 'poster' | 'dusk', shape: Shape): string => `${selector}{background-image:url(${plate(name, shape)})}`
  return '.home-first,.home-city__poster,.home-city__dusk{position:absolute;inset:0;background:#0c1a30 center/cover}'
    + '.home-first{position:fixed}'
    + shapes.map((shape) => `@media ${SHAPES[shape].media}{${at('.home-city__poster', 'poster', shape)}${at('.home-first,.home-city__dusk', 'dusk', shape)}}`).join('')
    + shapes.map((shape) => `@media ${SHAPES[shape].media} and ${STILL}{${at('.home-first,.home-city__dusk', 'poster', shape)}}`).join('')
}
