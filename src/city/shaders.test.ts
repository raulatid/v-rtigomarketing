import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { kinds, Press, writeShaders } from './shaders'

/** A card that takes some pictures to write each shader, and says how many it had at once. */
function card(pictures: number) {
  const coming = new Map<object, number>(), targets: unknown[] = [], asked: THREE.Object3D[] = []
  let now = 0, target: unknown = null, most = 0
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: (to: unknown) => { target = to },
    compile(mesh: THREE.Mesh) {
      expect(mesh.children).toHaveLength(0)
      asked.push(mesh)
      targets.push(target)
      coming.set(mesh.material as THREE.Material, now + pictures)
      most = Math.max(most, [...coming.values()].filter((at) => at > now).length)
    },
    properties: { get: (material: object) => ({ currentProgram: { isReady: () => coming.get(material)! <= now } }) },
  } as unknown as THREE.WebGLRenderer
  return { writer: { renderer, camera: new THREE.Camera(), rest: async () => { now += 1 } }, asked, targets, get most() { return most }, get now() { return now }, get target() { return target } }
}
const shape = new THREE.PlaneGeometry()
const pieces = (many: number): THREE.Mesh[] => Array.from({ length: many }, () => new THREE.Mesh(shape, new THREE.MeshBasicMaterial()))

describe('writing shaders', () => {
  it('asks for one of each, and for a crowd apart', () => {
    const [one] = pieces(1), group = new THREE.Group()
    group.add(one!, new THREE.Mesh(shape, one!.material), new THREE.InstancedMesh(shape, one!.material, 2))
    expect(kinds(group)).toHaveLength(2)
  })
  it('never has more than two on their way, and waits for the last', async () => {
    const all = pieces(9), group = new THREE.Group().add(...all), slow = card(5)
    all[0]!.add(all[1]!)
    await writeShaders(slow.writer, group, new THREE.Scene())
    expect(slow.asked).toHaveLength(9)
    expect(slow.most).toBe(2)
    expect(slow.now).toBeGreaterThanOrEqual(20)
    expect(all[0]!.children).toEqual([all[1]])
  })
  it('writes them for where they will be drawn, and leaves the screen as it was', async () => {
    const mirror = new THREE.WebGLRenderTarget(4, 4), quick = card(0)
    await writeShaders(quick.writer, pieces(3), new THREE.Scene(), mirror)
    expect(quick.targets).toEqual([mirror, mirror, mirror])
    expect(quick.target).toBeNull()
  })
  it('waits for the shader it asked for, though the piece is drawn meanwhile with the one it had', async () => {
    const programs = new Map<object, { isReady(): boolean }>(), properties = { get: (material: object) => ({ currentProgram: programs.get(material) }) }
    let now = 0, most = 0
    const asked: number[] = [], renderer = { getRenderTarget: () => null, setRenderTarget: () => {}, properties, compile(mesh: THREE.Mesh) { const at = now + 5; asked.push(at); most = Math.max(most, asked.filter((one) => one > now).length); programs.set(mesh.material as THREE.Material, { isReady: () => at <= now }) } } as unknown as THREE.WebGLRenderer
    // The city goes on being drawn, and each piece with what it had for the screen.
    const rest = async (): Promise<void> => { now += 1; for (const one of programs.keys()) programs.set(one, { isReady: () => true }) }
    await writeShaders({ renderer, camera: new THREE.Camera(), rest }, pieces(6), new THREE.Scene(), new THREE.WebGLRenderTarget(4, 4))
    expect(most).toBe(2)
    expect(now).toBeGreaterThanOrEqual(15)
  })
  it('does not wait for ever for a card that does not answer', async () => {
    const lost = card(Infinity)
    await writeShaders(lost.writer, pieces(2), new THREE.Scene())
    expect(lost.now).toBeLessThan(400)
  })
})

describe('one line for everything', () => {
  const program = (ready = false) => { const one = { ready, isReady: () => one.ready }; return one }
  it('says that something is being written until it is, and one press is that of its card', () => {
    const card = {}, press = Press.for(card), one = program()
    press.asked([one, undefined])
    expect(Press.for(card).busy).toBe(true)
    expect(Press.for({}).busy).toBe(false)
    one.ready = true
    expect(press.busy).toBe(false)
  })
  it('asks for nothing new while somebody is sending, unless there is somebody at the door', async () => {
    const patient = card(0), hurried = card(0), all = pieces(1)
    let done = (): void => {}
    for (const { writer } of [patient, hurried]) void Press.for(writer.renderer).send(() => new Promise((over) => { const before = done; done = () => { before(); over() } }))
    const waiting = writeShaders(patient.writer, all, new THREE.Scene())
    await writeShaders({ ...hurried.writer, together: () => 16 }, all, new THREE.Scene())
    expect([patient.asked.length, hurried.asked.length]).toEqual([0, 1])
    done()
    await waiting
    expect(patient.asked).toHaveLength(1)
  })
  it('does not stand aside for ever', async () => {
    const stuck = card(0)
    void Press.for(stuck.writer.renderer).send(() => new Promise(() => {}))
    await writeShaders(stuck.writer, pieces(1), new THREE.Scene())
    expect(stuck.asked).toHaveLength(1)
    expect(stuck.now).toBeLessThan(200)
  })
})
