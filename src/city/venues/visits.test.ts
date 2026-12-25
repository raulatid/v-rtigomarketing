import * as THREE from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Crossing } from '../crossing'
import { GATES, type Venue } from './venue'
import { createVisits, NOTHING, type VisitState } from './visits'

type Host = { rest(): Promise<void>; together(): number; covered(): Promise<number>; warm(object: unknown): Promise<void> }
const made = vi.hoisted(() => ({ hosts: {} as Record<string, unknown>, venues: {} as Record<string, unknown> }))
const opener = (name: string) => async (host: unknown): Promise<unknown> => { made.hosts[name] = host; return made.venues[name] }
vi.mock('./theatre', () => ({ openTheatre: (host: unknown) => opener('services')(host) }))
vi.mock('./belfry', () => ({ openBelfry: (host: unknown) => opener('belfry')(host) }))
vi.mock('./arena', () => ({ openArena: (host: unknown) => opener('cases')(host) }))
vi.mock('./wheelRide', () => ({ openWheel: (host: unknown) => opener('wheel')(host) }))

vi.stubGlobal('requestAnimationFrame', (done: () => void) => setTimeout(done, 0))
const place = (extra: Partial<Venue> = {}): Venue => ({ indoors: null, left: false, step: vi.fn(), go: vi.fn(), turn: vi.fn(), release: vi.fn(), press: vi.fn(), over: () => false, leave: vi.fn(), dispose: vi.fn(), approach: vi.fn(), ...extra })
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0))

function city(spare: (which: string) => boolean = () => false, still = false, crossing: Crossing | null = null, onOut = vi.fn()) {
  const states: (VisitState | null)[] = [], camera = new THREE.PerspectiveCamera(46, 1.6)
  camera.position.set(0, 128, 420)
  const warm = vi.fn(async (_piece: unknown, turn: () => Promise<number>) => { sent.push(await turn()) }), sent: number[] = []
  const visits = createVisits({ camera, scene: new THREE.Scene(), still, small: false, warm } as never, { quiet: () => true, spare, crossing, onVisit: (state) => states.push(state), onChoose: vi.fn(), onOut })
  /** The flight to the gate, and nothing else. */
  const fly = (): void => { for (let i = 0; i < 120; i += 1) visits.step(0.05, i * 0.05) }
  return { visits, states, sent, fly, camera }
}

describe('what is made ready before anybody asks for it', () => {
  beforeEach(() => { made.hosts = {}; made.venues = { services: place(), belfry: place() } })

  it('is both the theatre and the belfry, and neither notices until somebody is on the way to it', async () => {
    const { visits } = city(), items: never[] = []
    visits.expect('services', items)
    visits.expect('belfry', NOTHING)
    await settle()
    const { services, belfry } = made.venues as Record<string, Venue>
    expect(services!.approach).not.toHaveBeenCalled()
    expect(belfry!.approach).not.toHaveBeenCalled()
    made.hosts = {}
    visits.climb('belfry', GATES.cases)
    await settle()
    expect(belfry!.approach).toHaveBeenCalledOnce()
    // The one that was ready, and not another; and the theatre goes on waiting.
    expect(made.hosts).toEqual({})
    expect(services!.approach).not.toHaveBeenCalled()
  })

  it('takes its time with nobody waiting, and makes haste for whoever is', async () => {
    const { visits } = city(), items: never[] = []
    visits.expect('services', items)
    await settle()
    const host = made.hosts.services as Host
    expect(host.together()).toBe(1)
    visits.open('services', items)
    expect(host.together()).toBe(4)
  })

  it('is never more than two', async () => {
    const { visits } = city()
    made.venues = { services: place(), belfry: place(), cases: place() }
    visits.expect('services', [])
    visits.expect('belfry', NOTHING)
    await settle()
    made.hosts = {}
    visits.expect('cases', [])
    await settle()
    expect(made.hosts).toEqual({})
    // Unless there is a finger on the third.
    visits.expect('cases', [], true)
    await settle()
    expect(Object.keys(made.hosts)).toEqual(['cases'])
  })

  it('lets go of the one a hand was on, when it goes to another or nobody comes', async () => {
    let clock = 1000
    const time = vi.spyOn(performance, 'now').mockImplementation(() => clock), geometry = { dispose: vi.fn() }
    made.venues = { services: place(), belfry: place(), cases: place(), wheel: new Promise(() => {}) }
    const { visits } = city()
    visits.expect('services', [])
    visits.expect('belfry', NOTHING)
    visits.expect('cases', [], true)
    await settle()
    visits.expect('wheel', NOTHING, true)
    await settle()
    const { services, belfry, cases } = made.venues as Record<string, Venue>
    expect(cases!.dispose).toHaveBeenCalledOnce()
    // Half made, and waiting for a moment that does not come: what it has on the card goes too.
    const failed = vi.fn(), half = (made.hosts.wheel as Host).warm({ traverse: (each: (one: unknown) => void) => each({ geometry }) }).catch(failed)
    clock += 15_000
    visits.expect('wheel', NOTHING, true)
    clock += 15_000
    visits.step(0.05, 1)
    await settle()
    expect(failed).not.toHaveBeenCalled()
    clock += 6000
    visits.step(0.05, 2)
    await half
    expect([failed.mock.calls.length, geometry.dispose.mock.calls.length]).toEqual([1, 1])
    // The two that are always there stay.
    expect(services!.dispose).not.toHaveBeenCalled()
    expect(belfry!.dispose).not.toHaveBeenCalled()
    time.mockRestore()
  })

  it('is thrown away with the city', async () => {
    const { visits } = city()
    visits.expect('services', [])
    visits.expect('belfry', NOTHING)
    await settle()
    visits.dispose()
    await settle()
    for (const one of Object.values(made.venues) as Venue[]) expect(one.dispose).toHaveBeenCalledOnce()
  })
})

describe('what the card has to finish, and stops for', () => {
  const picture = async (): Promise<void> => { await settle(); await settle(); await settle() }
  beforeEach(() => { made.hosts = {}; made.venues = { services: new Promise(() => {}) } })

  it('goes as one sets off or at the gate, and not on the way between them', async () => {
    const { visits, sent, fly, states } = city(), items: never[] = []
    visits.expect('services', items)
    await settle()
    const host = made.hosts.services as Host
    void host.warm({})
    await picture()
    expect(sent).toEqual([])
    visits.open('services', items)
    visits.step(0.05, 0)
    await picture()
    expect(sent).toEqual([4])
    for (let i = 0; i < 10; i += 1) visits.step(0.05, i * 0.05)
    void host.warm({})
    await picture()
    expect(sent).toEqual([4])
    fly()
    await picture()
    expect(sent).toEqual([4, Infinity])
    // And the page is told, for it to draw its curtain over the doors.
    expect(states.at(-1)).toMatchObject({ id: 'services', inside: false, waiting: true })
  })

  it('goes before anybody comes, if there is a moment to spare', async () => {
    const { visits, sent } = city((which) => which === 'services')
    made.venues.belfry = new Promise(() => {})
    visits.expect('belfry', NOTHING)
    visits.expect('services', [])
    await settle()
    for (const host of Object.values(made.hosts) as Host[]) void host.warm({})
    await picture()
    expect(sent).toEqual([4])
  })

  it('is kept for the next time by whoever thinks better of it half way', async () => {
    let open = (_: unknown): void => {}
    made.venues = { services: new Promise((done) => { open = done }) }
    const { visits, sent, fly, states } = city(), items: never[] = []
    visits.open('services', items)
    for (let i = 0; i < 10; i += 1) visits.step(0.05, i * 0.05)
    await settle()
    void (made.hosts.services as Host).warm({})
    visits.leave()
    await picture()
    expect([sent.length, visits.id]).toEqual([0, null])
    made.hosts = {}
    visits.open('services', items)
    const venue = place()
    open(venue)
    fly()
    await picture()
    visits.step(0.05, 9)
    // The one of before, and not another.
    expect(made.hosts).toEqual({})
    expect(sent).toHaveLength(1)
    expect(venue.dispose).not.toHaveBeenCalled()
    expect(states.at(-1)).toMatchObject({ inside: true, waiting: false })
  })

  it('never goes if the city does', async () => {
    let idle = false
    const { visits, sent } = city(() => idle)
    visits.expect('services', [])
    await settle()
    void (made.hosts.services as Host).warm({})
    visits.dispose()
    idle = true
    visits.step(0.05, 1)
    void (made.hosts.services as Host).warm({})
    await picture()
    expect(sent).toEqual([])
  })
})

describe('the way into a place on a telephone', () => {
  const picture = async (): Promise<void> => { await settle(); await settle(); await settle() }
  /** The doorway, with a hand on its clock. */
  const doorway = () => {
    const said: string[] = [], one = { shut: false, close: () => { if (said.at(-1) !== 'close') said.push('close') }, step: (ready: boolean) => ready, clear: () => said.push('clear'), near: () => said.push('near'), settle: () => {}, dispose: () => {} }
    return { said, one }
  }

  it('draws nothing new in the air: all of it at once behind the doorway, and the rest a piece at a time', async () => {
    let open = (_: unknown): void => {}
    made.hosts = {}
    made.venues = { services: new Promise((done) => { open = done }) }
    const { said, one } = doorway(), { visits, sent, states } = city(() => false, false, one), items: never[] = []
    visits.open('services', items)
    await settle()
    const host = made.hosts.services as Host
    void host.warm({})
    let flown = 0
    for (; !said.length; flown += 0.05) { visits.step(0.05, flown); await settle() }
    // A short flight, whatever the distance; and it closes before it ends.
    expect(flown).toBeGreaterThan(0.7)
    expect(flown).toBeLessThan(1.6)
    for (let i = 0; i < 20; i += 1) visits.step(0.05, 2)
    await picture()
    expect([said, sent, visits.hidden]).toEqual([['close'], [], false])
    one.shut = true
    visits.step(0.05, 3)
    await picture()
    expect([sent, visits.hidden]).toEqual([[Infinity], true])
    // Nobody is told that it waits: the curtain over the doors is the other one.
    expect(states.some((state) => state?.waiting)).toBe(false)
    open(place())
    await picture()
    visits.step(0.05, 4)
    one.shut = false
    void host.warm({})
    await picture()
    expect(states.at(-1)).toMatchObject({ inside: true })
    expect(sent).toEqual([Infinity, 1])
  })

  it('waits behind it for the rest of the place, but not for long, and nothing goes by there', async () => {
    let clock = 1000, finish = (): void => {}
    const time = vi.spyOn(performance, 'now').mockImplementation(() => clock)
    const hall = place({ whole: new Promise<void>((done) => { finish = done }) })
    made.venues = { services: hall }
    const { one } = doorway(), { visits, states, fly } = city(() => false, false, { ...one, step: (ready) => ready })
    visits.open('services', [])
    await settle()
    fly()
    expect(states.at(-1)).toMatchObject({ inside: false })
    expect(vi.mocked(hall.step).mock.calls.every(([elapsed]) => elapsed < 0.001)).toBe(true)
    clock += 1000
    visits.step(0.05, 7)
    expect(states.at(-1)).toMatchObject({ inside: true })
    expect(hall.step).toHaveBeenLastCalledWith(0.05, 7)
    finish()
    time.mockRestore()
  })

  it('has no doorway for a place that is there already, and none of it is left behind by whoever turns back', async () => {
    made.venues = { services: place() }
    const { said, one } = doorway(), { visits, states, fly } = city(() => false, false, one), items: never[] = []
    visits.expect('services', items)
    await settle()
    visits.open('services', items)
    await settle()
    fly()
    expect(said).toEqual([])
    expect(states.at(-1)).toMatchObject({ inside: true })
    made.venues = { belfry: new Promise(() => {}) }
    visits.leave()
    ;(made.venues as Record<string, unknown>).services = undefined
    const other = city(() => false, false, one)
    other.visits.climb('belfry', GATES.cases)
    other.visits.step(0.05, 0)
    other.visits.leave()
    expect(said).toEqual(['clear'])
  })
})

describe('a gate that is only passed', () => {
  const FAR = { ...GATES.cases, at: [0, 150, 300] as const, look: [0, 150, 100] as const, from: [0, -14, 80] as const, within: 2, drift: 26 }
  beforeEach(() => { made.hosts = {}; made.venues = {} })
  const paces = (camera: THREE.Camera, visits: ReturnType<typeof city>['visits'], seconds: number): number[] => {
    const all: number[] = [], before = new THREE.Vector3()
    for (let t = 0; t < seconds; t += 1 / 60) { before.copy(camera.position); visits.step(1 / 60, t); all.push(before.distanceTo(camera.position) * 60) }
    return all
  }

  it('is never stood still at, nor has a curtain, while nobody opens it', async () => {
    made.venues.belfry = new Promise(() => {})
    const { visits, states, camera } = city()
    visits.climb('belfry', FAR)
    const all = paces(camera, visits, 6), late = all.slice(130)
    expect(Math.min(...late)).toBeGreaterThan(12)
    // Neither a stop nor a jolt where the curve lets go.
    all.slice(1).forEach((pace, i) => expect(Math.abs(pace - all[i]!)).toBeLessThan(9))
    expect(states.some((state) => state?.waiting)).toBe(false)
  })

  it('goes on by itself on a telephone while the card may be stopped, and has no doorway', async () => {
    let open = (_: unknown): void => {}
    made.venues.belfry = new Promise((done) => { open = done })
    const said: string[] = [], say = (what: string) => () => { if (said.at(-1) !== what) said.push(what) }
    const { visits, states, camera } = city(undefined, false, { shut: false, close: say('close'), step: (ready) => ready, clear: say('clear'), near: say('near'), settle: say('settle'), dispose: () => {} })
    said.length = 0
    visits.climb('belfry', FAR)
    said.length = 0
    paces(camera, visits, 1)
    expect(said).toEqual([])
    paces(camera, visits, 2)
    expect(said).toEqual(['near'])
    open(place())
    await settle()
    visits.step(1 / 60, 3)
    expect(said).toEqual(['near', 'settle'])
    expect(states.at(-1)).toMatchObject({ inside: true })
  })

  it('is come back from without stopping there: the city is told the pace', async () => {
    const pace = new THREE.Vector3(-90, 0, 120), onOut = vi.fn(), one = Object.assign(place(), { pace, left: true })
    made.venues.belfry = Promise.resolve(one)
    const { visits, camera } = city(undefined, false, null, onOut)
    visits.climb('belfry', FAR)
    await settle()
    paces(camera, visits, 3)
    visits.leave()
    visits.step(1 / 60, 4)
    expect(onOut).toHaveBeenCalledWith(FAR.look[0], FAR.look[2], pace)
  })

  it('does not drift for ever', async () => {
    made.venues.belfry = new Promise(() => {})
    const { visits, camera } = city()
    visits.climb('belfry', FAR)
    paces(camera, visits, 90)
    expect(300 - camera.position.z).toBeLessThan(321)
  })

  it('is stood at like any other by whoever asked for less motion', async () => {
    made.venues.belfry = new Promise(() => {})
    const { visits, states, camera } = city(undefined, true)
    visits.climb('belfry', FAR)
    paces(camera, visits, 1)
    expect(camera.position.toArray()).toEqual([0, 150, 300])
    expect(states.at(-1)?.waiting).toBe(true)
  })
})

describe('a place that opens before all of it is made', () => {
  it('lets one in, and the rest of the city goes on waiting until it is whole', async () => {
    let finish = (): void => {}
    made.venues = { services: place({ whole: new Promise<void>((done) => { finish = done }) }) }
    const { visits, states } = city()
    visits.open('services', [])
    await settle()
    for (let i = 0; i < 120; i += 1) visits.step(0.05, i * 0.05)
    expect(states.at(-1)).toMatchObject({ id: 'services', inside: true })
    expect((made.venues.services as Venue).step).toHaveBeenCalled()
    expect(visits.coming).toBe(true)
    finish()
    await settle()
    expect(visits.coming).toBe(false)
  })
})
