import * as THREE from 'three'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GATES, type Venue } from './venue'
import { createVisits, NOTHING, type VisitState } from './visits'

type Host = { rest(): Promise<void>; together(): number }
const made = vi.hoisted(() => ({ hosts: {} as Record<string, unknown>, venues: {} as Record<string, unknown> }))
const opener = (name: string) => async (host: unknown): Promise<unknown> => { made.hosts[name] = host; return made.venues[name] }
vi.mock('./theatre', () => ({ openTheatre: (host: unknown) => opener('services')(host) }))
vi.mock('./belfry', () => ({ openBelfry: (host: unknown) => opener('belfry')(host) }))

const place = (extra: Partial<Venue> = {}): Venue => ({ indoors: null, left: false, step: vi.fn(), go: vi.fn(), turn: vi.fn(), release: vi.fn(), press: vi.fn(), over: () => false, leave: vi.fn(), dispose: vi.fn(), approach: vi.fn(), ...extra })
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0))

function city() {
  const states: (VisitState | null)[] = [], camera = new THREE.PerspectiveCamera(46, 1.6)
  camera.position.set(0, 128, 420)
  const visits = createVisits({ camera, scene: new THREE.Scene(), still: false, small: false } as never, { quiet: () => true, onVisit: (state) => states.push(state), onChoose: vi.fn(), onOut: vi.fn() })
  return { visits, states }
}

describe('what is made ready before anybody asks for it', () => {
  beforeEach(() => { made.hosts = {}; made.venues = { services: place(), belfry: place() } })

  it('is both the theatre and the belfry, and neither notices until somebody is on the way to it', async () => {
    const { visits } = city(), items: never[] = []
    await visits.expect('services', items)
    await visits.expect('belfry', NOTHING)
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
    await visits.expect('services', items)
    const host = made.hosts.services as Host
    expect(host.together()).toBe(1)
    visits.open('services', items)
    expect(host.together()).toBe(4)
  })

  it('is thrown away with the city', async () => {
    const { visits } = city()
    await visits.expect('services', [])
    await visits.expect('belfry', NOTHING)
    visits.dispose()
    await settle()
    for (const one of Object.values(made.venues) as Venue[]) expect(one.dispose).toHaveBeenCalledOnce()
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
