import * as THREE from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GATES, type PlaceId, type Venue } from './venue'
import { byPieces, createVisits, NOTHING, type VisitState } from './visits'

type Host = { rest(): Promise<void>; together(): number; covered(evenly?: boolean): Promise<number>; warm(object: unknown, aloft?: boolean): Promise<void> }
const made = vi.hoisted(() => ({ hosts: {} as Record<string, unknown>, venues: {} as Record<string, unknown> }))
const opener = (name: string) => async (host: unknown): Promise<unknown> => { made.hosts[name] = host; return made.venues[name] }
vi.mock('./theatre', () => ({ openTheatre: (host: unknown) => opener('services')(host) }))
vi.mock('./belfry', () => ({ openBelfry: (host: unknown) => opener('belfry')(host) }))
vi.mock('./arena', () => ({ openArena: (host: unknown) => opener('cases')(host) }))
vi.mock('./wheelRide', () => ({ openWheel: (host: unknown) => opener('wheel')(host) }))

vi.stubGlobal('requestAnimationFrame', (done: () => void) => setTimeout(done, 0))
const place = (extra: Partial<Venue> = {}): Venue => ({ indoors: null, left: false, step: vi.fn(), go: vi.fn(), turn: vi.fn(), release: vi.fn(), press: vi.fn(), over: () => false, leave: vi.fn(), dispose: vi.fn(), approach: vi.fn(), ...extra })
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0))

function city(spare: (which: string) => boolean = () => false, still = false, onOut = vi.fn(), telephone = {}) {
  const states: (VisitState | null)[] = [], camera = new THREE.PerspectiveCamera(46, 1.6)
  camera.position.set(0, 128, 420)
  const warm = vi.fn(async (_piece: unknown, turn: () => Promise<number>) => { sent.push(await turn()) }), sent: number[] = []
  const visits = createVisits({ camera, scene: new THREE.Scene(), still, small: false, warm } as never, { quiet: () => true, spare, onVisit: (state) => states.push(state), onChoose: vi.fn(), onOut, ...telephone })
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

  it('goes as one sets off, or little by little as one gets there, and not on the way between them', async () => {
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
    expect(sent).toEqual([4, 1])
    void host.warm({})
    visits.step(0.05, 9)
    await picture()
    expect(sent).toEqual([4, 1, 3])
    // It waits there with the city before it, and nothing over it.
    expect(states.at(-1)).toEqual({ id: 'services', index: 0, count: 0, inside: false })
  })

  it('does not wait for the gate if it is seen from the air, whatever the screen', async () => {
    const { visits, sent } = city(), items: never[] = []
    visits.open('services', items)
    await settle()
    for (let i = 0; i < 12; i += 1) visits.step(0.05, i * 0.05)
    const host = made.hosts.services as Host
    void host.warm({})
    await picture()
    expect(sent).toEqual([])
    void host.warm({}, true)
    await picture()
    expect(sent).toEqual([1])
  })

  it('goes all the way there on a telephone, one piece to a picture, and before that under the finger that is about to ask for it', async () => {
    let finger = true
    const { visits, sent } = city(undefined, undefined, undefined, { aloft: true, pressed: () => finger }), items: never[] = []
    visits.expect('services', items, true)
    await settle()
    const host = made.hosts.services as Host
    void host.warm({})
    await picture()
    expect(sent).toEqual([1])
    // It was moved away: whoever turns the city has nothing stop under the hand.
    finger = false
    void host.warm({})
    visits.step(0.05, 0)
    await picture()
    expect(sent).toEqual([1])
    visits.open('services', items)
    for (let i = 0; i < 12; i += 1) visits.step(0.05, i * 0.05)
    await picture()
    void host.warm({})
    await picture()
    expect(sent).toEqual([1, 4, 1])
  })

  it('is told evenly, by whoever asks for that: one at a time all the way there, none in the last metres, and the rest at the gate', async () => {
    const { visits } = city(), items: never[] = [], steps = (n: number): void => { for (let i = 0; i < n; i += 1) visits.step(0.05, i * 0.05) }
    visits.open('services', items)
    await settle()
    const host = made.hosts.services as Host
    expect(await host.covered(true)).toBe(4)
    steps(12)
    expect(await host.covered(true)).toBe(1)
    // Whoever does not ask for it waits, as always, on a computer.
    const other = vi.fn()
    void host.covered().then(other)
    await settle()
    expect(other).not.toHaveBeenCalled()
    let many = 1, flown = 12
    for (; many === 1 && flown < 400; flown += 1) { steps(1); many = await host.covered(true) }
    expect(many).toBe(0)
    let last = 0
    for (; many === 0 && last < 40; last += 1) { steps(1); many = await host.covered(true) }
    expect(many).toBe(3)
    // Half a second, and a picture more or less.
    expect(last * 0.05).toBeGreaterThan(0.45)
    expect(last * 0.05).toBeLessThan(0.7)
  })

  it('waits for the flight, over the map, if any piece of it is too heavy for one picture', () => {
    expect((['cases', 'services', 'blog', 'belfry', 'wheel', 'boat', 'helicopter', 'christ'] satisfies PlaceId[]).filter((id) => !byPieces(id))).toEqual(['belfry', 'boat'])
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
    expect(states.at(-1)).toMatchObject({ inside: true })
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

describe('a gate that is only passed', () => {
  const FAR = { ...GATES.cases, at: [0, 150, 300] as const, look: [0, 150, 100] as const, from: [0, -14, 80] as const, within: 2, drift: 26 }
  beforeEach(() => { made.hosts = {}; made.venues = {} })
  const paces = (camera: THREE.Camera, visits: ReturnType<typeof city>['visits'], seconds: number): number[] => {
    const all: number[] = [], before = new THREE.Vector3()
    for (let t = 0; t < seconds; t += 1 / 60) { before.copy(camera.position); visits.step(1 / 60, t); all.push(before.distanceTo(camera.position) * 60) }
    return all
  }

  it('is never stood still at while nobody opens it', async () => {
    made.venues.belfry = new Promise(() => {})
    const { visits, camera } = city()
    visits.climb('belfry', FAR)
    const all = paces(camera, visits, 6), late = all.slice(130)
    expect(Math.min(...late)).toBeGreaterThan(12)
    // Neither a stop nor a jolt where the curve lets go.
    all.slice(1).forEach((pace, i) => expect(Math.abs(pace - all[i]!)).toBeLessThan(9))
  })

  it('is come back from without stopping there: the city is told the pace', async () => {
    const pace = new THREE.Vector3(-90, 0, 120), onOut = vi.fn(), one = Object.assign(place(), { pace, left: true })
    made.venues.belfry = Promise.resolve(one)
    const { visits, camera } = city(undefined, false, onOut)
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
    const { visits, camera } = city(undefined, true)
    visits.climb('belfry', FAR)
    paces(camera, visits, 1)
    expect(camera.position.toArray()).toEqual([0, 150, 300])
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
