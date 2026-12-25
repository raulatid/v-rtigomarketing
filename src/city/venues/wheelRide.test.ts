import { describe, expect, it } from 'vitest'
import { Clay } from './belfryClay'
import { HITHER, layCabin, LOWERED, OF, YONDER } from './wheelCabin'
import { along, bringing, CABIN, clearance, clearFlight, DECK, DRAWN, FIGS, GATE, GOES, gateFrom, gazeAt, Hanging, leanAt, leaving, LEGS, LOW, PACE, pinAt, PLATFORM, RIDE, rideAt, RIM, seated, SIZE, STANDING, toCity, toWheel, TURN, Turning, type Vec3, wayIn, wayOut, WHEEL } from './wheelPlan'

const { PI, abs, min, max, hypot, sin, cos } = Math
const TURNS = Array.from({ length: 180 }, (_, i) => (i / 180) * PI * 2)
const YAWS = Array.from({ length: 24 }, (_, i) => (i / 24) * PI * 2)

describe('the wheel in its place', () => {
  it('goes from the city to its own metres and back', () => {
    for (const p of [[0, 0, 0], [-376, 12, 159.5], [120, 40, -300]] as const) toCity(toWheel(p)).forEach((c, i) => expect(c).toBeCloseTo(p[i]!, 9))
    // The cathedral, in the middle of the city, is on the side by which one goes up.
    expect(toWheel([0, 0, 0])[0]).toBeGreaterThan(300)
  })

  it('is one of the great ones, with cabins that are still for six', () => {
    expect(WHEEL.hub + RIM.outer + RIM.thick).toBeGreaterThan(57)
    expect(WHEEL.hub + RIM.outer + RIM.thick).toBeLessThan(59)
    expect(WHEEL.cabins).toBe(42)
    // Two metres of floor and two of ceiling, more or less.
    expect(CABIN.half * 2).toBeLessThan(2.2)
    expect(CABIN.ceiling - CABIN.floor).toBeLessThan(2.2)
    expect(CABIN.foot).toBeCloseTo(DRAWN.foot * SIZE, 9)
  })

  it('stands clear of the figs, and the inner rim passes under the windows of whoever is at the top', () => {
    for (const { from, to, thick } of LEGS) for (let i = 0; i <= 40; i += 1) for (const [u, w, wide, tall] of FIGS) {
      const t = i / 40, [a, y, c] = from.map((p, k) => p + (to[k]! - p) * t) as [number, number, number]
      if (y < tall + 1) expect(hypot(a - u, c - w) - wide - thick).toBeGreaterThan(0.5)
    }
    // Under the crowns of the figs it is narrower than what there is between them; over them, nothing holds it.
    for (const turn of TURNS) for (const [u, w, wide, tall] of FIGS) { const [a, y] = pinAt(turn); if (y + CABIN.foot < tall) expect(max(hypot(a - u, w) - wide, abs(w) - wide - CABIN.deep)).toBeGreaterThan(0.3) }
    expect(RIM.outer - RIM.inner).toBeGreaterThan(-CABIN.sill)
  })

  it('has cabins that fit between its rims, over its platform and beside each other', () => {
    expect(CABIN.deep + 0.05).toBeLessThan(RIM.aside - RIM.thick)
    expect(pinAt(LOW)[1] + CABIN.foot).toBeGreaterThan(PLATFORM)
    for (const turn of TURNS) {
      const a = pinAt(turn), b = pinAt(turn + TURN), du = abs(a[0] - b[0]), [high, lowest] = a[1] > b[1] ? [a, b] : [b, a]
      const apart = max(du - CABIN.half * 2, high[1] + CABIN.foot - (lowest[1] + CABIN.roof))
      expect(apart, String(turn)).toBeGreaterThan(0.01)
    }
  })
})

describe('how it turns', () => {
  const run = (wheel: Turning, seconds: number, each?: (angle: number, pace: number) => void): void => { for (let i = 0; i < seconds * 60; i += 1) { wheel.step(1 / 60); each?.(wheel.angle, wheel.pace) } }

  it('takes two minutes by itself, and less than one with somebody on it', () => {
    const wheel = new Turning()
    let far = 0, before = wheel.angle
    run(wheel, 60, (angle) => { far += (angle - before + PI * 2) % (PI * 2); before = angle })
    expect(far / (PI * 2)).toBeCloseTo((60 * PACE) / (PI * 2), 2)
    let seconds = 0
    for (let turn = 0; turn < PI * 2; seconds += 1 / 60) turn += rideAt(turn) / 60
    expect(seconds).toBeGreaterThan(45)
    expect(seconds).toBeLessThan(55)
    expect(rideAt(PI / 2)).toBeLessThan(RIDE)
  })

  it('brings a cabin to the platform in time from any turn, only forwards and without a jerk', () => {
    for (let k = 0; k < 40; k += 1) for (const seconds of [1.4, 2.6, 3.7]) for (const pace of [0, PACE, PACE * 2.2, rideAt(0)]) {
      const wheel = new Turning()
      wheel.angle = (k / 40) * TURN + 1
      wheel.pace = pace
      const which = wheel.call(seconds)
      let before = wheel.angle, fastest = 0
      run(wheel, seconds + 0.1, (angle) => { expect(angle).toBeGreaterThanOrEqual(before - 1e-9); fastest = max(fastest, wheel.pace); before = angle })
      expect(wheel.waiting).toBe(true)
      expect(wheel.pace).toBe(0)
      const [u, y] = pinAt(wheel.angle + which * TURN)
      expect(u).toBeCloseTo(0, 6)
      expect(y).toBeCloseTo(WHEEL.hub - WHEEL.radius, 6)
      // As a bicycle at the rim, at most, however little time it has.
      expect(fastest * WHEEL.radius).toBeLessThan(6.5)
    }
  })

  it('goes from one pace to another without anybody noticing the step', () => {
    const wheel = new Turning()
    wheel.call(2)
    run(wheel, 2.5)
    wheel.go((angle) => rideAt(angle))
    let before = wheel.pace, most = 0
    run(wheel, 16, (_, pace) => { most = max(most, abs(pace - before) * 60); before = pace })
    expect(abs(wheel.pace - rideAt(wheel.angle))).toBeLessThan(0.02)
    // A metre a second, each second, at the rim: a tenth of what one weighs.
    expect(most * WHEEL.radius).toBeLessThan(1.3)
    wheel.go(() => PACE)
    run(wheel, 16)
    expect(wheel.pace).toBeCloseTo(PACE, 3)
  })

  it('swings the cabin a little, and never more', () => {
    const wheel = new Turning(), hanging = new Hanging()
    wheel.call(1)
    let most = 0
    for (let i = 0; i < 60 * 90; i += 1) {
      if (i === 90) wheel.go(rideAt)
      wheel.step(1 / 60)
      hanging.step(1 / 60, wheel.angle, wheel.pace, i / 60, 1)
      most = max(most, abs(hanging.lean), abs(hanging.roll))
    }
    expect(most).toBeGreaterThan(0.002)
    expect((most * 180) / PI).toBeLessThan(2.2)
  })
})

describe('the eyes of whoever rides', () => {
  it('stay inside the cabin whichever way they look, a hand and a half from everything', () => {
    let least = Infinity
    for (const upright of [false, true]) for (const yaw of YAWS) {
      for (const turn of TURNS) { const [u, y, w] = seated(yaw, upright, leanAt(turn)); least = min(least, CABIN.half - abs(u), CABIN.deep - abs(w), CABIN.lintel - y + 0.1, y - CABIN.sill) }
      const [u, y, w] = seated(yaw, upright)
      expect(CABIN.half - abs(u)).toBeGreaterThan(0.45)
      expect(CABIN.deep - abs(w)).toBeGreaterThan(0.45)
      expect(CABIN.lintel - y).toBeGreaterThan(0.4)
      expect(y - CABIN.sill).toBeGreaterThan(0.5)
      // Back from the window they look through; on an upright screen, by it.
      if (upright) expect(sin(yaw) * u + cos(yaw) * w).toBeGreaterThan(0)
      else expect(sin(yaw) * u + cos(yaw) * w).toBeLessThan(-0.3)
    }
    // And whichever way they lean to see the tower.
    expect(least).toBeGreaterThan(0.45)
  })

  it('never touch the ground nor the iron, all the way round', () => {
    for (const turn of TURNS) for (const yaw of YAWS) {
      const [u, y] = pinAt(turn), [a, b, c] = seated(yaw, yaw > PI, leanAt(turn))
      expect(clearance([u + a, y + b, c], turn, 0), `${turn} ${yaw}`).toBeGreaterThan(0.5)
    }
    expect(pinAt(PI / 2)[1] + seated(0, false)[1]).toBeGreaterThan(56)
  })

  it('have nothing of the wheel before the tower, neither on the way up nor at the top', () => {
    const [x, , z] = toWheel([0, 0, 0])
    for (const upright of [false, true]) for (const turn of [0, 0.3, 0.6, PI / 2 - 0.12, PI / 2, PI / 2 + 0.12]) {
      const eye = seated(gazeAt(turn, upright).yaw, upright, leanAt(turn)), pin = pinAt(turn), far = hypot(x - pin[0], z), to = [(x - pin[0]) / far, z / far] as const
      // The corner post, and the panes to its sides.
      const post = hypot(CABIN.half - eye[0], -CABIN.deep - eye[2]), off = (CABIN.half - eye[0]) * to[1] - (-CABIN.deep - eye[2]) * to[0]
      expect((Math.asin(abs(off) / post) * 180) / PI, `${upright} ${turn} post`).toBeGreaterThan(5)
      // And, out of it, the rims, the spokes and the other cabins, up to where the tower is alone.
      for (let k = 14; k < 60; k += 1) { const t = k / 6; expect(clearance([pin[0] + eye[0] + to[0] * t, pin[1] + eye[1], eye[2] + to[1] * t], turn, 0), `${upright} ${turn} ${t}`).toBeGreaterThan(0.12) }
    }
  })

  it('look at the cathedral on the way up and from the top, go all the way round, and turn the head slowly', () => {
    const [x, , z] = toWheel([0, 0, 0]), way = Math.atan2(x, z)
    // In the picture all the way up, on an upright screen too, that shows some nineteen degrees to each side of the middle.
    for (const turn of [0, PI / 4, PI / 2]) { expect(abs(gazeAt(turn).yaw - way)).toBeLessThan(0.3); expect(abs(gazeAt(turn, true).yaw - way)).toBeLessThan(0.26) }
    // Nothing moves between sitting down and the first of it.
    expect(gazeAt(LOW, false, true).yaw).toBeCloseTo(gazeAt(-0.1).yaw, 2)
    // On an upright screen the next cabin is in the picture on sitting down, and one turns from it to the cathedral as slowly as from anything else.
    const pin = pinAt(LOW), next = pinAt(LOW + TURN), eye = seated(gazeAt(LOW, true, true).yaw, true)
    expect(abs(Math.atan2(next[0] - pin[0] - eye[0], -eye[2]) - gazeAt(LOW, true, true).yaw) * 180 / PI).toBeLessThan(3)
    for (let turn = LOW; turn < LOW + 1.9; turn += 0.01) {
      const d = gazeAt(turn + 0.001, true, true).yaw - gazeAt(turn, true, true).yaw
      expect(d).toBeGreaterThanOrEqual(-1e-9)
      expect(((d / 0.001) * rideAt(turn) * 180) / PI).toBeLessThan(20)
    }
    expect(gazeAt(LOW + 1.2, true, true).yaw).toBeCloseTo(gazeAt(LOW, false, true).yaw, 6)
    expect(gazeAt(LOW + 1e-6).yaw + PI * 2).toBeCloseTo(gazeAt(LOW - 1e-6).yaw, 3)
    // And each time round it is there again.
    for (const upright of [false, true]) expect(abs(gazeAt(LOW, upright).yaw - gazeAt(LOW, upright, true).yaw)).toBeLessThan(0.33)
    let round = 0
    for (const turn of TURNS) {
      const step = 0.001, d = gazeAt(turn + step).yaw - gazeAt(turn).yaw, turned = Math.atan2(sin(d), cos(d))
      expect(turned).toBeGreaterThanOrEqual(-1e-9)
      expect(((turned / step) * rideAt(turn) * 180) / PI).toBeLessThan(20)
      expect(abs(gazeAt(turn).pitch)).toBeLessThan(0.12)
      round += (turned / step) * ((PI * 2) / TURNS.length)
    }
    expect(abs(round - PI * 2)).toBeLessThan(0.15)
  })
})

describe('its benches', () => {
  const laid = (fine: boolean): Clay => { const clay = new Clay(), turns = layCabin(clay, fine); while (!turns.next().done); return clay }
  /** From the lowest to the highest of what one of the backs is made of. */
  const back = (clay: Clay, which: number): [number, number] => {
    const { kind, position } = clay as unknown as { kind: number[]; position: number[] }, high = position.filter((_, i) => i % 3 === 1 && kind[((i - 1) / 3) * 4 + 1] === OF.hide && kind[((i - 1) / 3) * 4 + 2] === which)
    return [min(...high), max(...high)]
  }

  it('have a back that is out of the way of whoever looks out, and into the next cabin', () => {
    for (const fine of [true, false]) for (const which of [HITHER, YONDER]) {
      const [low, high] = back(laid(fine), which)
      // One leans against it up to the shoulder blades.
      expect(high).toBeGreaterThan(DRAWN.sill + 0.3)
      expect(high).toBeLessThan(DRAWN.lintel - 0.6)
      // In the rider's it takes four fingers of the window and no more, and in the others the near one takes none.
      expect(high - LOWERED.mine).toBeLessThan(DRAWN.sill + 0.06)
      expect(high - LOWERED.near).toBeLessThan(DRAWN.sill)
      // And it does not come out by the floor.
      expect(low - max(LOWERED.mine, LOWERED.near)).toBeGreaterThan(DRAWN.floor)
    }
  })

  it('cost a telephone less than the slats did', () => {
    expect(laid(false).triangles).toBeLessThan(5014)
    expect(laid(true).triangles).toBeLessThan(6100)
  })
})

describe('the way in and the way out', () => {
  it('goes in by the door, without touching the legs, the rail or its frame', () => {
    for (const side of [-1, 1]) for (const upright of [false, true]) {
      const points = wayIn(side, upright, gazeAt(LOW).yaw), floor = pinAt(LOW)[1]
      for (let i = 0; i <= 200; i += 1) {
        const p = along(points, i / 200), [u, y, w] = p
        expect(clearance(p, LOW, 0), String(i)).toBeGreaterThan(0.4)
        // The rail of the platform, and the door.
        if (abs(w - DECK.long + 0.2) < 0.3) { expect(y).toBeGreaterThan(PLATFORM + 1.35); expect(abs(u)).toBeLessThan(DECK.way - 0.2) }
        if (w > CABIN.deep - 0.1 && w < CABIN.deep + 0.15) { expect(abs(u)).toBeLessThan(CABIN.door - 0.22); expect(floor + CABIN.lintel - y).toBeGreaterThan(0.35) }
      }
      along(points, 1).forEach((c, i) => expect(c).toBeCloseTo(points.at(-1)![i]!, 9))
    }
  })

  it('has a gate that the flight reaches without going through the wheel, from anywhere in the city', () => {
    for (let a = 0; a < 24; a += 1) for (const [far, high] of [[60, 40], [140, 60], [300, 130], [700, 260], [1400, 500]] as const) {
      const from = toCity([cos((a / 24) * PI * 2) * far, high, sin((a / 24) * PI * 2) * far]), gate = gateFrom(from), at = toWheel(gate.at), o = toCity([0, 0, 0])
      const last = toWheel([gate.from[0] + o[0], gate.from[1], gate.from[2] + o[2]])
      expect(clearFlight(toWheel(from), at, last), `${a} ${far}`).toBe(true)
      expect(at[1]).toBeCloseTo(STANDING, 9)
      expect(abs(at[0])).toBeCloseTo(GATE[0], 9)
    }
  })

  it('leaves by a window with room outside it, wherever the cabin is and wherever one looks', () => {
    let closest = Infinity
    for (let i = 0; i < 72; i += 1) for (const yaw of YAWS.filter((_, k) => k % 6 === 0)) for (const upright of [false, true]) {
      const turn = (i / 72) * PI * 2, from: Vec3 = seated(yaw, upright), exit = wayOut(turn, yaw, from, upright)
      let room = Infinity
      for (const pace of [PACE, rideAt(turn)]) for (let k = 0; k <= 300; k += 1) {
        const t = k / 300, now = turn + pace * GOES * t, pin = pinAt(now), [a, b, c] = leaving(from, exit, t, pin, upright)
        room = min(room, clearance([pin[0] + a, pin[1] + b, c], now, 0))
      }
      closest = min(closest, room)
      expect(room, `${i} ${yaw}`).toBeGreaterThan(0.2)
      // And ends where the whole of it is in the picture, over the roofs and the trees.
      const pin = pinAt(turn + PACE * GOES), end = leaving(from, exit, 1, pin, upright)
      expect(hypot(pin[0] + end[0], end[2])).toBeGreaterThan(upright ? 105 : 78)
      expect(pin[1] + end[1]).toBeGreaterThan(30)
    }
    expect(closest).toBeLessThan(2)
  }, 20_000)

  it('has its cabin at the platform before anybody is at the gate', () => {
    for (const away of [0, 60, 400, 2000]) expect(bringing(away)).toBeLessThan(min(4.2, 1.9 + away / 520))
  })
})
