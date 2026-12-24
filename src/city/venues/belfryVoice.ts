/**
 * The bronze, made with numbers: every bell is a sum of tones that die away, each at its own pace, the low ones last. The tones are
 * the ones measured on the real bells (`belfryBells.ts`); what is worked out here is how loud each is, how long it stays and how
 * the tower answers. It plays into the site's own output, so its button and a hidden tab silence it like everything else.
 */
import { effectsOutput, soundBuses, startSound } from '../../app/audio/audioOutput'
import { seeded } from '../shape'
import type { Turns } from '../turns'
import type { Bell } from './belfryBells'

export interface Tone { hertz: number; loud: number; /** Seconds until a thousandth of it is left. */ lasts: number; /** Beats a second between its two halves: no bell is quite round. */ beats: number; /** Whether it is of the blow, and not of the song. */ strike: boolean }

/** Over the nominal, where the ones measured end: how many times it, how loud, how long. */
const UPPER = [[1.26, 0.2, 0.17], [1.5, 0.42, 0.2], [2, 0.34, 0.13], [2.52, 0.2, 0.085], [3.06, 0.15, 0.06], [3.7, 0.1, 0.042], [4.38, 0.07, 0.03], [5.1, 0.05, 0.022]] as const
/** Of the hum, the prime, the third, the fifth and the nominal. */
const LOUD = [0.62, 0.5, 0.8, 0.28, 0.7] as const, STAYS = [1, 0.6, 0.46, 0.3, 0.27] as const

export function tonesOf({ tones, wide }: Pick<Bell, 'tones' | 'wide'>): Tone[] {
  // The great ones go on for half a minute; a small one, for eight or nine seconds.
  const longest = 5 + 11.5 * wide, random = seeded(Math.round(wide * 1000 + tones[4])), nominal = tones[4]
  const low = tones.map((hertz, i): Tone => ({ hertz, loud: LOUD[i]!, lasts: longest * STAYS[i]!, beats: 0.25 + 0.9 * random(), strike: false }))
  return low.concat(UPPER.map(([times, loud, stays]) => ({ hertz: nominal * times * (1 + 0.012 * (random() - 0.5)), loud, lasts: Math.max(0.12, longest * stays), beats: 0.8 + 3 * random(), strike: true })))
}

type Wave = Float32Array<ArrayBuffer>
/** All of it, now. */
const atOnce = <T>(work: Turns<T>): T => { for (;;) { const step = work.next(); if (step.done) return step.value } }

/** Adds up the tones of one kind. `rate`: samples a second. */
export const cast = (...given: Parameters<typeof casting>): Wave => atOnce(casting(...given))
function* casting(tones: readonly Tone[], strike: boolean, rate: number, seconds: number, seed = 1): Turns<Wave> {
  const out = new Float32Array(Math.floor(rate * seconds)), random = seeded(seed)
  for (const { hertz, loud, lasts, beats, strike: kind } of tones) {
    if (kind !== strike || hertz > rate * 0.45) continue
    const fall = Math.exp(-6.9 / (lasts * rate))
    for (const [part, off] of [[0.68, -beats / 2], [0.32, beats / 2]] as const) {
      // A tone that turns: two products a sample, and no sine.
      const w = (2 * Math.PI * (hertz + off)) / rate, c = Math.cos(w) * fall, s = Math.sin(w) * fall, phase = random() * 0.6
      let x = Math.sin(phase) * loud * part, y = Math.cos(phase) * loud * part
      for (let i = 0; i < out.length; i += 1) {
        out[i]! += x
        const next = x * c + y * s
        y = y * c - x * s
        x = next
      }
      yield
    }
  }
  if (strike) {
    // Iron on bronze: a rap a few thousandths of a second long.
    let last = 0
    for (let i = 0; i < Math.min(out.length, rate * 0.05); i += 1) { const noise = random() * 2 - 1; out[i]! += (noise - last * 0.6) * 0.5 * Math.exp(-i / (rate * 0.0045)); last = noise }
  }
  // Bronze takes a moment to speak, more the song than the blow; and nothing may end with a click.
  const rise = rate * (strike ? 0.0008 : 0.006), end = rate * 0.4
  let peak = 0
  for (let i = 0; i < out.length; i += 1) { out[i]! *= Math.min(1, i / rise, (out.length - 1 - i) / end); peak = Math.max(peak, Math.abs(out[i]!)) }
  for (let i = 0; i < out.length; i += 1) out[i]! /= peak || 1
  return out
}

/** Samples a second: of a blow and of what the room answers, and of what has no highs. The output takes them at its own pace. */
const RATE = 44100, LOW = 12000
const soundOf = (wave: Wave, sampleRate: number): AudioBuffer => { const buffer = new AudioBuffer({ length: wave.length, numberOfChannels: 1, sampleRate }); buffer.copyToChannel(wave, 0); return buffer }

/** The room: stone all round and four great holes. Its walls answer at once, its vault a little after, and then it is out of the windows. */
function* echo(): Turns<Wave[]> {
  const rate = RATE, sides: Wave[] = []
  for (let side = 0; side < 2; side += 1) {
    const data = new Float32Array(Math.floor(rate * 1.6)), random = seeded(90 + side)
    let soft = 0
    for (let i = 0; i < data.length; i += 1) {
      const t = i / rate
      // The highs go first.
      soft += (random() * 2 - 1 - soft) * Math.max(0.12, 0.75 * Math.exp(-t * 2.6))
      data[i] = soft * Math.exp(-t * 4.1) * Math.min(1, t / 0.012) * 0.5
    }
    for (const [at, loud] of [[0.0131, 0.8], [0.0187, 0.62], [0.0262, 0.55], [0.0371, 0.6], [0.0522, 0.4], [0.0747, 0.3]] as const) data[Math.floor((at + side * 0.0017 * (random() - 0.3)) * rate)]! += loud * (random() > 0.5 ? 1 : -1)
    sides.push(data)
    yield
  }
  return sides
}
/** Four seconds of air that never repeat to the ear, low and slow. */
function air(): Wave {
  // Nothing in it is over a thousand hertz.
  const rate = LOW, data = new Float32Array(rate * 6), random = seeded(7), seam = rate
  let a = 0, b = 0
  for (let i = 0; i < data.length; i += 1) { a += (random() * 2 - 1 - a) * 0.11; b += (a - b) * 0.18; data[i] = b * 3 }
  // Its end runs into its beginning.
  for (let i = 0; i < seam; i += 1) { const t = i / seam; data[data.length - seam + i] = data[data.length - seam + i]! * (1 - t) + data[i]! * t }
  return data
}

/** Bells kept ready: the last ones rung. */
const KEPT = 6
/** Seconds the output takes to open the first time: a fade would swallow the first blow. */
const OPENS = 0.04

interface Cast { song: AudioBuffer; blow: AudioBuffer }
interface Room { ctx: AudioContext; bus: GainNode; dry: GainNode; wet: ConvolverNode; wind: GainNode; gust: BiquadFilterNode; stop(): void }

export function createVoice(bells: readonly Bell[]) {
  const ready = new Map<number, Cast>()
  let room: Room | null = null, gone = false, stone: Wave[] | null = null, wind: AudioBuffer | null = null
  const build = (): Room | null => {
    if (room) return room
    const buses = soundBuses()
    if (!buses) return null
    const { ctx, effects } = buses, bus = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createConvolver(), back = ctx.createGain(), hold = ctx.createDynamicsCompressor()
    // Six tonnes of bronze at two metres, and still nobody's ears hurt.
    hold.threshold.value = -14
    hold.ratio.value = 5
    hold.attack.value = 0.002
    hold.release.value = 0.35
    bus.gain.value = 1.5
    dry.gain.value = 0.85
    back.gain.value = 0.5
    // As many samples a second as the output has, or it will not take it: a hair longer or shorter, nobody can tell.
    stone ??= atOnce(echo())
    const answer = ctx.createBuffer(2, stone[0]!.length, ctx.sampleRate)
    stone.forEach((side, i) => { answer.copyToChannel(side, i) })
    wet.buffer = answer
    stone = null
    dry.connect(hold)
    dry.connect(wet).connect(back).connect(hold)
    hold.connect(bus).connect(effects)
    const blowing = ctx.createBufferSource(), gust = ctx.createBiquadFilter(), force = ctx.createGain()
    blowing.buffer = wind ??= soundOf(air(), LOW)
    blowing.loop = true
    gust.type = 'bandpass'
    gust.frequency.value = 320
    gust.Q.value = 0.6
    force.gain.value = 0
    blowing.connect(gust).connect(force).connect(bus)
    blowing.start()
    room = { ctx, bus, dry, wet, wind: force, gust, stop: () => { blowing.stop(); for (const node of [blowing, gust, force, dry, wet, back, hold, bus]) node.disconnect() } }
    return room
  }
  function* made(i: number): Turns<Cast> {
    let one = ready.get(i)
    if (one) ready.delete(i)
    else {
      // The song has nothing over two thousand hertz: a quarter of the samples say it all.
      const tones = tonesOf(bells[i]!), song = yield* casting(tones, false, LOW, Math.min(16, tones[0]!.lasts * 0.62), i + 1)
      const blow = yield* casting(tones, true, RATE, 2.6, i + 50)
      one = { song: soundOf(song, LOW), blow: soundOf(blow, RATE) }
      if (ready.size >= KEPT) ready.delete(ready.keys().next().value!)
    }
    ready.set(i, one)
    return one
  }
  return {
    /** Before anybody touches it, a little in each picture: the bell in front, and what the room answers. None of it needs an output yet. */
    *ready(i: number): Turns<void> {
      if (typeof AudioBuffer === 'undefined') return
      yield* made(i)
      if (!room) stone ??= yield* echo()
      wind ??= soundOf(air(), LOW)
      if (gone) { ready.clear(); stone = wind = null }
    },
    /** A hand is on a bell: by the time it rings, the output is open. Only from a press or a key. */
    wake(i: number): void {
      startSound(OPENS)
      const built = build()
      if (!built) return
      atOnce(made(i))
      if (built.ctx.state !== 'running') void built.ctx.resume().catch(() => {})
    },
    /** `strength`, 0 to 1; `aside`, -1 to the left of whoever listens and 1 to the right; `near`, 1 beside the ear. */
    ring(i: number, strength: number, aside: number, near: number): void {
      const output = effectsOutput(), at = output && build()
      if (!at) return
      const { ctx, dry, wind } = at, { song, blow } = atOnce(made(i)), now = ctx.currentTime, size = Math.min(1, 0.55 + bells[i]!.wide * 0.22)
      const pan = ctx.createStereoPanner(), dull = ctx.createBiquadFilter()
      pan.pan.value = Math.max(-0.75, Math.min(0.75, aside * 0.8))
      // A soft blow wakes the low tones; only a hard one, the bright ones.
      dull.type = 'lowpass'
      dull.frequency.value = 500 + 11500 * strength ** 1.5
      dull.connect(pan).connect(dry)
      const lasting = [[song, size * near * strength ** 0.75, dull], [blow, 0.62 * near * strength ** 1.35, dull]] as const
      for (const [buffer, loud, into] of lasting) {
        const source = ctx.createBufferSource(), gain = ctx.createGain()
        source.buffer = buffer
        // No two blows of a bell are the same.
        source.playbackRate.value = 1 + (Math.random() - 0.5) * 0.0012
        gain.gain.value = loud * 0.7
        source.connect(gain).connect(into)
        source.start(now)
        source.onended = () => { gain.disconnect(); if (buffer === song) { dull.disconnect(); pan.disconnect() } }
      }
      if (wind.gain.value < 0.001) wind.gain.linearRampToValueAtTime(0.16, now + 5)
    },
    /** The wind comes and goes: once a frame. */
    blow(strength: number): void {
      if (!room || room.wind.gain.value < 0.1) return
      room.gust.frequency.value = 210 + 260 * strength
      room.wind.gain.value = 0.11 + 0.1 * strength
    },
    /** The last blow is let ring on the way out. */
    dispose(): void {
      gone = true
      ready.clear()
      stone = wind = null
      if (!room) return
      const { ctx, bus, stop } = room
      bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime)
      bus.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.5)
      setTimeout(stop, 2700)
      room = null
    },
  }
}
export type Voice = ReturnType<typeof createVoice>
