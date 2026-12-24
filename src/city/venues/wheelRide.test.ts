import { describe, expect, it } from 'vitest'
import { along, bringing, CABIN, clearance, clearFlight, GOES, gateFrom, gazeAt, Hanging, leaving, LOW, PACE, pinAt, PLATFORM, RIDE, rideAt, RIM, seated, STANDING, toCity, toWheel, TURN, Turning, type Vec3, wayIn, wayOut, WHEEL } from './wheelPlan'

const { PI, abs, min, max, hypot, sin, cos } = Math
const TURNS = Array.from({ length: 180 }, (_, i) => (i / 180) * PI * 2)
const YAWS = Array.from({ length: 24 }, (_, i) => (i / 24) * PI * 2)

describe('the wheel in its place', () => {
  it('goes from the city to its own metres and back', () => {
    for (const p of [[0, 0, 0], [-376, 12, 159.5], [120, 40, -300]] as const) toCity(toWheel(p)).forEach((c, i) => expect(c).toBeCloseTo(p[i]!, 9))
    // The cathedral, in the middle of the city, is on the side by which one goes up.
    expect(toWheel([0, 0, 0])[0]).toBeGreaterThan(300)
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

  it('takes two minutes by itself, and three quarters of one with somebody on it', () => {
    const wheel = new Turning()
    let far = 0, before = wheel.angle
    run(wheel, 60, (angle) => { far += (angle - before + PI * 2) % (PI * 2); before = angle })
    expect(far / (PI * 2)).toBeCloseTo((60 * PACE) / (PI * 2), 2)
    let seconds = 0
    for (let turn = 0; turn < PI * 2; seconds += 1 / 60) turn += rideAt(turn) / 60
    expect(seconds).toBeGreaterThan(42)
    expect(seconds).toBeLessThan(48)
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
      // Two metres and a half a second at the rim, at most, however little time it has.
      expect(fastest * WHEEL.radius).toBeLessThan(5)
    }
  })

  it('goes from one pace to another without anybody noticing the step', () => {
    const wheel = new Turning()
    wheel.call(2)
    run(wheel, 2.5)
    wheel.go((angle) => rideAt(angle))
    let before = wheel.pace, most = 0
    run(wheel, 12, (_, pace) => { most = max(most, abs(pace - before) * 60); before = pace })
    expect(abs(wheel.pace - rideAt(wheel.angle))).toBeLessThan(0.02)
    // Under a metre a second, each second, at the rim.
    expect(most * WHEEL.radius).toBeLessThan(1.2)
    wheel.go(() => PACE)
    run(wheel, 12)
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
    for (const upright of [false, true]) for (const yaw of YAWS) {
      const [u, y, w] = seated(yaw, upright)
      expect(CABIN.half - abs(u)).toBeGreaterThan(0.45)
      expect(CABIN.deep - abs(w)).toBeGreaterThan(0.45)
      expect(CABIN.lintel - y).toBeGreaterThan(0.4)
      expect(y - CABIN.sill).toBeGreaterThan(0.5)
      // Back from the window they look through; on an upright screen, by it.
      if (upright) expect(sin(yaw) * u + cos(yaw) * w).toBeGreaterThan(0)
      else expect(sin(yaw) * u + cos(yaw) * w).toBeLessThan(-0.3)
    }
  })

  it('never touch the ground nor the iron, all the way round', () => {
    for (const turn of TURNS) for (const yaw of YAWS) {
      const [u, y] = pinAt(turn), [a, b, c] = seated(yaw, yaw > PI)
      expect(clearance([u + a, y + b, c], turn, 0), `${turn} ${yaw}`).toBeGreaterThan(0.5)
    }
    expect(pinAt(PI / 2)[1] + seated(0, false)[1]).toBeGreaterThan(27)
  })

  it('look at the cathedral on the way up and from the top, go all the way round, and turn the head slowly', () => {
    const [x, , z] = toWheel([0, 0, 0]), way = Math.atan2(x, z)
    for (const turn of [0, PI / 4, PI / 2]) expect(abs(gazeAt(turn).yaw - way)).toBeLessThan(0.26)
    // At the top, in the middle of the picture; and nothing moves between sitting down and the first of it.
    expect(abs(gazeAt(PI / 2).yaw - way)).toBeLessThan(0.05)
    expect(gazeAt(LOW, true).yaw).toBeCloseTo(gazeAt(-0.1).yaw, 2)
    expect(gazeAt(LOW + 1e-6).yaw + PI * 2).toBeCloseTo(gazeAt(LOW - 1e-6).yaw, 3)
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

describe('the way in and the way out', () => {
  it('goes in by the door, without touching the legs, the rail or its frame', () => {
    for (const side of [-1, 1]) for (const upright of [false, true]) {
      const points = wayIn(side, upright, gazeAt(LOW).yaw), floor = pinAt(LOW)[1]
      for (let i = 0; i <= 200; i += 1) {
        const p = along(points, i / 200), [u, y, w] = p
        expect(clearance(p, LOW, 0), String(i)).toBeGreaterThan(0.4)
        // The rail of the platform, and the door.
        if (abs(w - 4.5) < 0.3) expect(y).toBeGreaterThan(1.95 + 0.35)
        if (w > 0.62 && w < 1) { expect(abs(u)).toBeLessThan(CABIN.door - 0.22); expect(floor + CABIN.lintel - y).toBeGreaterThan(0.35) }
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
      expect(abs(at[0])).toBeCloseTo(1.9, 9)
    }
  })

  it('leaves by a window with room outside it, wherever the cabin is and wherever one looks', () => {
    let closest = Infinity
    for (let i = 0; i < 72; i += 1) for (const yaw of YAWS.filter((_, k) => k % 6 === 0)) for (const upright of [false, true]) {
      const turn = (i / 72) * PI * 2, from: Vec3 = seated(yaw, upright), exit = wayOut(turn, yaw, from)
      let room = Infinity
      for (const pace of [PACE, rideAt(turn)]) for (let k = 0; k <= 90; k += 1) {
        const t = k / 90, now = turn + pace * GOES * t, [pu, py] = pinAt(now), [a, b, c] = leaving(from, exit, t)
        room = min(room, clearance([pu + a, py + b, c], now, 0))
      }
      closest = min(closest, room)
      expect(room, `${i} ${yaw}`).toBeGreaterThan(0.2)
      const end = leaving(from, exit, 1)
      expect(hypot(end[0], end[2])).toBeGreaterThan(9)
    }
    expect(closest).toBeLessThan(2)
  })

  it('has its cabin at the platform before anybody is at the gate', () => {
    for (const away of [0, 60, 400, 2000]) expect(bringing(away)).toBeLessThan(min(4.2, 1.9 + away / 520))
  })
})
