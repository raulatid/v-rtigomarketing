/**
 * People who are looked at from two metres: no card draws skin, hair and wool well enough for that in a sixtieth of a second,
 * so they were worked out beforehand (`CREDITS.md`) and come as a picture and, after it, as a film of ten seconds that ends
 * where it began. Nothing is asked for until the visitor comes near, and until it arrives they are the ones that the city
 * always had. Whoever wants no motion, and any screen that will not play a film by itself, stays with the picture.
 */
import * as THREE from 'three'
import { loadImage } from './surfaces'

/** The bytes of each file: the stamp it is asked for with, so that browsers may keep it for good. */
export const PICTURES = {
  terrace: 58_438, 'terrace-small': 19_414,
} as const
export const FILMS = { terrace: 369_159, 'terrace-small': 143_947 } as const
export const FOLDER = '/city/people/'

/** Metres from which the picture is asked for, the film too, and it goes. */
const PICTURE = 230, FILM = 110
/** Seconds that one takes to give way to the other. */
const FADE = 0.45

/** With all its smaller sizes, for whoever sees it from the air. The file is upside down for the card, and stays so. */
export async function hang(name: keyof typeof PICTURES): Promise<THREE.Texture> {
  const picture = new THREE.Texture(await loadImage(`${FOLDER}${name}.webp?v=${PICTURES[name]}`))
  picture.flipY = false
  picture.anisotropy = 4
  picture.needsUpdate = true
  return picture
}

const blank = (): THREE.Texture => {
  const one = new THREE.DataTexture(new Uint8Array(4), 1, 1)
  one.needsUpdate = true
  return one
}

export interface Filmed {
  uniforms: { uPicture: { value: THREE.Texture }; uFilm: { value: THREE.Texture }; uShare: { value: number } }
  /** Whether there is anybody to be seen yet. */
  readonly ready: boolean
  /** Seconds since the film began; 0 in the picture, that is where it begins. */
  readonly time: number
  /** Once a frame. `live`: metres from which it moves. */
  step(far: number, elapsed: number): void
}

/** `others`: what else has to be there for the picture to be any use. */
export function createFilmed(name: 'terrace', { still, small, live }: { still: boolean; small: boolean; live: number }, others: () => Promise<unknown> = async () => {}): Filmed {
  const file = small ? `${name}-small` as const : name, uniforms = { uPicture: { value: blank() }, uFilm: { value: blank() }, uShare: { value: 0 } }
  let asked = false, ready = false, going = false, video: HTMLVideoElement | null = null
  const fetchFilm = (): HTMLVideoElement => {
    const one = document.createElement('video')
    // An iPhone starts by itself only what is silent and stays in its place, and it reads that in the tag.
    one.muted = one.loop = one.playsInline = true
    for (const name of ['muted', 'playsinline']) one.setAttribute(name, '')
    one.preload = 'auto'
    one.src = `${FOLDER}${file}.mp4?v=${FILMS[file]}`
    const film = new THREE.VideoTexture(one)
    film.flipY = false
    uniforms.uFilm.value = film
    return one
  }
  return {
    uniforms,
    get ready() { return ready },
    get time() { return video && uniforms.uShare.value > 0 ? video.currentTime : 0 },
    step(far, elapsed) {
      if (!asked && far < PICTURE) {
        asked = true
        // If it does not come, the ones there were stay.
        Promise.all([hang(file), others()]).then(([picture]) => { uniforms.uPicture.value = picture; ready = true }, () => {})
      }
      if (still || !ready) return
      if (!video) { if (far < FILM) video = fetchFilm(); return }
      if (far < live !== going) {
        going = !going
        // From the start, that is what the picture shows. A telephone that is saving its battery says no, and the picture stays.
        if (going && uniforms.uShare.value === 0) { if (video.currentTime) video.currentTime = 0; video.play().catch(() => {}) }
      }
      // Not before there is a first picture of it on the card: until then it is black.
      const playing = going && !video.paused && video.readyState >= 2 && uniforms.uFilm.value.version > 0, share = uniforms.uShare
      share.value = Math.min(1, Math.max(0, share.value + (playing ? elapsed : -elapsed) / FADE))
      if (!going && share.value === 0 && !video.paused) video.pause()
    },
  }
}

/** One and the other are laid out alike, and nobody can tell when one gives way. */
export const FILMED = /* glsl */ `
uniform sampler2D uPicture;
uniform sampler2D uFilm;
uniform float uShare;
/** As it was painted, not yet turned into light. */
vec3 filmed(vec2 at) {
  vec3 c = texture2D(uPicture, at).rgb;
  return uShare > 0.0 ? mix(c, texture2D(uFilm, at).rgb, uShare) : c;
}
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
`
