/**
 * The pictures the home loads behind: the city's first frame, once with every light on (`poster`), once with the
 * town's power cut (`dusk`), and when each point of it comes on and how far away it is (`dusk-map`). Taken by
 * `scripts/murcia-city/plates.js`. Read here, by the worker and by `vite.config.ts`, which writes them into the head.
 */
export const SHAPES = {
  /** `horizon` and `moon`: how far down the plate they are. */
  wide: { media: '(orientation: landscape)', tail: '', aspect: 2304 / 960, fov: 46, lookAt: 40, horizon: 0.21, moon: 0.118 },
  tall: { media: '(orientation: portrait)', tail: '-narrow', aspect: 1180 / 1576, fov: 62, lookAt: 28, horizon: 0.3, moon: 0.16 },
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

/** How much of its light the dark town keeps at first, in linear light. The veil over the picture and the drawing that takes over from it (`show.ts`) are one thing. */
export const DARK = 0.42
const VEIL = `rgba(0,0,0,${(1 - DARK ** (1 / 2.2)).toFixed(3)})`

/** How much has loaded, and of what. There from the first paint, and counting: with no script yet, by itself. */
export const WAIT_MARKUP = '<div class="home-wait" aria-hidden="true"><p><b></b> %</p><span>Cargando Murcia</span></div>'
/** How far it counts before there is a script to ask: what comes first is a part of the load too. */
const FIRST = 8
const WAIT = "@font-face{font-family:'Vertigo Display';font-weight:200 700;font-display:swap;src:url(/fonts/general-sans-variable-49d3fbd2.woff2) format('woff2')}"
  + "@property --home-said{syntax:'<integer>';inherits:true;initial-value:0}"
  + `@keyframes home-said{to{--home-said:${FIRST}}}`
  + ".home-wait{position:absolute;inset:0;z-index:1;padding-top:max(84px,11.5vh);color:#fff;font-family:'Vertigo Display',system-ui,sans-serif;text-align:center;pointer-events:none;transition:opacity 300ms ease;animation:home-said 7s cubic-bezier(.1,.6,.4,1) forwards}"
  + '.home-wait[data-done]{opacity:0}'
  + '.home-wait p{margin:0;font-size:min(19vw,150px);font-weight:500;line-height:1;letter-spacing:-.03em;font-variant-numeric:tabular-nums}'
  + '.home-wait[data-drawn] p{visibility:hidden}'
  + '.home-wait b{font-weight:inherit;counter-reset:said var(--home-said)}.home-wait b:empty::before{content:counter(said)}'
  + '.home-wait span{display:block;margin-top:6px;font-size:1.0625rem;font-weight:500;line-height:1.3}'
  + '@media (orientation:landscape){.home-wait{padding-top:max(58px,10.4vh)}.home-wait p{font-size:clamp(54px,12.4vh,132px)}}'

/** What the number says already, when the script gets here. */
export function saidSoFar(): number {
  const wait = typeof document === 'undefined' ? null : document.querySelector('.home-wait')
  const said = wait ? parseInt(getComputedStyle(wait).getPropertyValue('--home-said'), 10) : 0
  return said >= 0 ? Math.min(said, FIRST) : 0
}

/**
 * The same rules paint the page before React (`home-first`) and after it, so the picture does not move when one takes
 * over from the other. Inline in the head: the style sheet comes with the script.
 */
export function plateStyle(): string {
  const at = (selector: string, name: 'poster' | 'dusk', shape: Shape): string => `${selector}{background-image:${name === 'dusk' ? `linear-gradient(${VEIL},${VEIL}),` : ''}url(${plate(name, shape)})}`
  return '.home-first,.home-city__poster,.home-city__dusk{position:absolute;inset:0;background:#081222 center/cover}'
    + '.home-first{position:fixed}'
    + WAIT
    + shapes.map((shape) => `@media ${SHAPES[shape].media}{${at('.home-city__poster', 'poster', shape)}${at('.home-first,.home-city__dusk', 'dusk', shape)}}`).join('')
    + shapes.map((shape) => `@media ${SHAPES[shape].media} and ${STILL}{${at('.home-first,.home-city__dusk', 'poster', shape)}}`).join('')
}
