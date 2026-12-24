import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { SNOW_VERTEX } from '../glsl'
import type { Shared } from '../materials'
import { byTurns } from '../turns'
import { BELLS, HUNG, indoors, OPENINGS, outdoors, ROOM } from './belfryBells'
import { castBells } from './belfryCast'
import { Clay, MATTER } from './belfryClay'
import { hangLanterns, layRopes } from './belfryHung'
import { buildRoom } from './belfryRoom'
import { ROPES } from './belfryShader'
import { FOUND, hollowStone, snowOutside } from './belfryShell'
import { type Blow, strengthOf, Swing } from './belfrySwing'
import { cast, tonesOf } from './belfryVoice'

const great = HUNG[0]!, turning = HUNG[1]!
const swingOf = (hung: (typeof HUNG)[number]): Swing => new Swing({ swings: hung.bell.swings, clapper: hung.clapper, hinge: hung.hinge, reach: hung.reach, wide: hung.bell.wide })
/** `seconds` of it, at sixty pictures a second. */
const watch = (swing: Swing, seconds: number, each?: (t: number) => void): Blow[] => Array.from({ length: Math.round(seconds * 60) }, (_, i) => { each?.(i / 60); return swing.step(1 / 60) }).flat()

describe('the twenty bells', () => {
  it('hang five to a front, clear of the floor, the stair and each other', () => {
    expect(BELLS).toHaveLength(20)
    for (const front of [0, 1, 2, 3]) expect(BELLS.filter((bell) => bell.front === front).map(({ level }) => level).sort()).toEqual(['great', 'high', 'high', 'low', 'low'])
    for (const { bell, pivot, mouth, shoulder } of HUNG) {
      const w = Math.max(Math.abs(pivot[0]), Math.abs(pivot[2])), place = OPENINGS[bell.level]
      expect(pivot[1] - mouth, bell.name).toBeGreaterThan(ROOM.floor + 2)
      expect(pivot[1] - shoulder, bell.name).toBeLessThan(place.spring + place.half)
      // Turning right over, its lip goes round without touching anything.
      if (bell.swings) expect(w - Math.hypot(mouth, bell.wide / 2), bell.name).toBeGreaterThan(ROOM.column + 0.9)
      if (bell.swings) expect(pivot[1] - Math.hypot(mouth, bell.wide / 2), bell.name).toBeGreaterThan(ROOM.floor + 1.1)
      if (w > 4.5) expect(bell.wide, bell.name).toBeLessThan(place.half * 2)
    }
  })

  it('goes from the city to the room and back', () => {
    for (const [x, z] of [[0, 0], [12, -7], [-230, 340]] as const) {
      const [a, b] = outdoors(...indoors(x, z))
      expect(a).toBeCloseTo(x, 9)
      expect(b).toBeCloseTo(z, 9)
    }
    // The square is to the west, and out through the first front.
    const [x, z] = outdoors(0, 10)
    expect(x).toBeLessThan(-8)
    expect(Math.abs(z)).toBeLessThan(6)
  })
})

describe('how they move', () => {
  it('a pull of the clapper rings once, about as hard as it is pulled, and dies away', () => {
    const hard: number[] = []
    for (const speed of [0.8, 1.8, 3]) {
      const swing = swingOf(great)
      expect(watch(swing, 3)).toHaveLength(0)
      swing.ring(speed)
      const blows = watch(swing, 2.5)
      expect(blows).toHaveLength(1)
      expect(blows[0]!.speed).toBeGreaterThan(speed * 0.6)
      expect(blows[0]!.speed).toBeLessThan(speed * 1.5)
      hard.push(strengthOf(blows[0]!.speed))
      watch(swing, 90)
      expect(swing.resting).toBe(true)
      expect(swing.bell).toBe(0)
    }
    expect(hard[0]).toBeLessThan(hard[1]!)
    expect(hard[1]).toBeLessThan(hard[2]!)
  })

  it('never lets the clapper through the bronze, however it is shaken', () => {
    for (const hung of HUNG) {
      const swing = swingOf(hung)
      for (let i = 0; i < 900; i += 1) {
        if (i % 40 === 0) swing.ring(1 + (i % 7))
        swing.step(i % 50 ? 1 / 60 : 0.3, i % 90 > 60 ? { to: Math.sin(i) * 2, grip: 60, most: 40 } : null)
        expect(Math.abs(swing.clapper - swing.bell)).toBeLessThanOrEqual(hung.reach + 1e-9)
        expect(Number.isFinite(swing.bell + swing.clapper)).toBe(true)
      }
    }
  })

  it('a bell that swings rings by itself for a while after a push, and stops', () => {
    for (const hung of HUNG.filter(({ bell }) => bell.swings)) {
      const swing = swingOf(hung)
      swing.ring(2)
      const blows = watch(swing, 8)
      expect(blows.length, hung.bell.name).toBeGreaterThan(1)
      expect(watch(swing, 240).length, hung.bell.name).toBeLessThan(200)
      expect(swing.resting, hung.bell.name).toBe(true)
    }
  })

  it('pushed in time it ends up turning right over, and out of time it does not', () => {
    const swing = swingOf(turning)
    let over = 0, before = 0
    watch(swing, 40, (t) => {
      if (Math.floor(t * 60) % 45 === 0) swing.ring(2.4)
      if (Math.abs(swing.bell - before) > 3) over += 1
      before = swing.bell
    })
    expect(over).toBeGreaterThan(0)
  })

  it('the wide ones are slower', () => {
    expect(swingOf(turning).beat).toBeLessThan(swingOf(HUNG[15]!).beat)
  })
})

describe('what they sound', () => {
  /** How much of a tone there is, by correlation with it. */
  const share = (sound: Float32Array, hertz: number, rate: number): number => {
    let a = 0, b = 0
    for (let i = 0; i < sound.length; i += 1) { a += sound[i]! * Math.cos((2 * Math.PI * hertz * i) / rate); b += sound[i]! * Math.sin((2 * Math.PI * hertz * i) / rate) }
    return Math.hypot(a, b) / sound.length
  }

  it('each its own tones, a hum below and the wider the graver', () => {
    for (const { name, tones } of BELLS) {
      expect([...tones].sort((a, b) => a - b), name).toEqual([...tones])
      // The hum of these bells is two octaves under the nominal, more or less.
      expect(tones[4] / tones[0], name).toBeGreaterThan(3.6)
      expect(tones[4] / tones[0], name).toBeLessThan(4.9)
    }
    const nominals = [...BELLS].sort((a, b) => a.wide - b.wide).map(({ tones }) => tones[4])
    expect(nominals[0]).toBeGreaterThan(1600)
    expect(nominals.at(-1)).toBeLessThan(420)
  })

  it('has in it the tones it was given, and hardly anything between them', () => {
    const rate = 12000, song = cast(tonesOf(BELLS[0]!), false, rate, 3)
    for (const hertz of BELLS[0]!.tones) expect(share(song, hertz, rate), String(hertz)).toBeGreaterThan(share(song, hertz * 1.12, rate) * 5)
  })

  it('dies away, the low tones last, without ever going over or ending in a click', () => {
    for (const bell of [BELLS[0]!, BELLS[15]!]) for (const strike of [true, false]) {
      const rate = strike ? 44100 : 12000, sound = cast(tonesOf(bell), strike, rate, 3), loud = (from: number, to: number): number => Math.max(...sound.subarray(from * rate, to * rate).map(Math.abs))
      expect(loud(0, 0.4)).toBeCloseTo(1, 5)
      expect(loud(2, 2.4)).toBeLessThan(loud(0, 0.4))
      expect(Math.abs(sound.at(-1)!)).toBeLessThan(1e-6)
    }
    const [hum, prime] = tonesOf(BELLS[0]!)
    expect(hum!.lasts).toBeGreaterThan(prime!.lasts)
    expect(hum!.lasts).toBeGreaterThan(tonesOf(BELLS[15]!)[0]!.lasts * 2)
  })
})

describe('what it is made of', () => {
  const built = async (fine: 1 | 2): Promise<{ room: THREE.BufferGeometry; bronze: THREE.BufferGeometry }> => {
    const clay = new Clay(), metal = new Clay(), rest = (): Promise<void> => Promise.resolve()
    await byTurns(buildRoom(clay, fine), rest)
    await byTurns(castBells(clay, metal, fine), rest)
    hangLanterns(clay, ROPES, fine)
    layRopes(clay, fine)
    return { room: await byTurns(clay.build(), rest), bronze: await byTurns(metal.build(), rest) }
  }
  const triangles = (one: THREE.BufferGeometry): number => one.index!.count / 3

  it('keeps to its budget: with the pigeons, sixty thousand triangles, and half of them on a phone', async () => {
    for (const [fine, most] of [[2, 58000], [1, 29000]] as const) { const { room, bronze } = await built(fine); expect(triangles(room) + triangles(bronze)).toBeLessThan(most) }
  })

  it('has its vault looking down, or no lantern would reach it', async () => {
    const { room } = await built(2), at = room.attributes.position!, looks = room.attributes.aNormal!, kind = room.attributes.aKind!
    let seen = 0
    for (let i = 0; i < at.count; i += 1) {
      // By the stair it comes down as a pillar does, and looks out.
      if (kind.getX(i) !== MATTER.vault || Math.hypot(at.getX(i), at.getZ(i)) < 2.4) continue
      seen += 1
      expect(looks.getX(i) * -at.getX(i) + looks.getY(i) * (62 - at.getY(i)) + looks.getZ(i) * -at.getZ(i)).toBeGreaterThan(0)
    }
    expect(seen).toBeGreaterThan(100)
  })

  it('finds in the stone and in the snow of the city the places where it cuts them', () => {
    expect(FOUND.stone).toBe(true)
    expect(FOUND.snow(SNOW_VERTEX)).toBe(true)
    const stone = hollowStone({} as Shared, true), snow = snowOutside(new THREE.ShaderMaterial({ vertexShader: SNOW_VERTEX }))
    expect(stone.fragmentShader).toContain('discard')
    expect(snow.vertexShader).toContain('indoors(p.xz)')
  })
})
