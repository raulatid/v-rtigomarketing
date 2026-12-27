/**
 * The way into the theatre, as whoever is going there sees it from the air: the three bays of its porch with their iron gates
 * and their doors, in the long shader of the stone, which gives the walnut its grain and the glass the hall behind it. It is the first thing
 * that is made of the visit, and it stands there while one is still far off: the doors used to be flat paint all the way down,
 * and to turn into wood with somebody standing before them. What is left out of a telephone's landmark is here as well, and the
 * ground one stands on before them (`theatreSquare.ts`).
 *
 * Once there it stays, for whoever comes out, and for whoever comes again. The landmark is behind it with its doors shut.
 */
import * as THREE from 'three'
import { Mason, paint } from '../landmarks/mason'
import { raise } from '../landmarks/raise'
import { Press, writeShaders } from '../shaders'
import { doorLeaf, DOORS, FACADE, FLOOD, gateLeaf, onArch, PORCH, STEPS, through } from './theatreDoors'
import { square } from './theatreSquare'
import type { VenueHost } from './venue'

type Host = Pick<VenueHost<never>, 'scene' | 'camera' | 'renderer' | 'materials' | 'shared' | 'warm' | 'rest'> & { /** The shaders before the stone, as `createPace` says. */ evenly: boolean }
export interface Porch {
  /** How far the gates and the doors of the middle bay are open, from 0 to 1. */
  open(gated: number, doored: number): void
}
/** Whatever it is made of, the shader is the same. */
const CHIP = paint(0xffffff, 'plaster')
interface Leaf { mesh: THREE.Mesh; /** Radians, inwards. */ turn(angle: number): void }

const mason = (): Mason => {
  const m = new Mason(), { x, z, ux, uz } = FACADE
  m.flood = FLOOD
  m.at([x, z], [x + ux * 10, z + uz * 10])
  return m
}

/** One leaf that turns on its hinge. The city's stone has no matrix of its own, so its corners are moved. */
function leaf(material: THREE.Material, hinge: number, d: number, way: 1 | -1, carve: (m: Mason) => void): Leaf {
  const m = mason(), { x, z, ux, uz } = FACADE
  carve(m)
  const stone = m.carve(), geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(stone.position.slice(), 3), face = new THREE.BufferAttribute(stone.face.slice(), 4)
  position.setUsage(THREE.DynamicDrawUsage)
  face.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', position).setAttribute('aFace', face).setAttribute('aPaint', new THREE.BufferAttribute(stone.paint, 4, true)).setAttribute('aWash', new THREE.BufferAttribute(stone.wash, 4, true)).setIndex(new THREE.BufferAttribute(stone.index, 1))
  const mesh = new THREE.Mesh(geometry, material), hx = x + ux * hinge - uz * d, hz = z + uz * hinge + ux * d
  mesh.matrixAutoUpdate = false
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius += 2
  let last = 0
  return {
    mesh,
    turn(angle) {
      if (angle === last) return
      last = angle
      const c = Math.cos(angle * way), s = Math.sin(angle * way), { position: p, face: f } = stone, to = position.array, at = face.array
      for (let i = 0, k = 0; i < p.length; i += 3, k += 4) {
        const dx = p[i]! - hx, dz = p[i + 2]! - hz, nx = f[k]!, nz = f[k + 2]!
        to[i] = hx + dx * c + dz * s
        to[i + 2] = hz - dx * s + dz * c
        at[k] = Math.round(nx * c + nz * s)
        at[k + 2] = Math.round(nz * c - nx * s)
      }
      position.needsUpdate = face.needsUpdate = true
    },
  }
}

/** A sheet that nobody sees fills the three arches once all of this is drawn: nothing of the landmark gets past it. */
export function seal(): THREE.BufferGeometry {
  const { bays, w, step, out } = PORCH, corners: number[] = [], index: number[] = []
  for (const u of bays) {
    const first = corners.length / 3
    for (const at of [[-w / 2, step], [w / 2, step], ...Array.from({ length: STEPS + 1 }, (_, i) => onArch(STEPS - i))] as const) corners.push(FACADE.x + FACADE.ux * (u + at[0]) - FACADE.uz * out, at[1], FACADE.z + FACADE.uz * (u + at[0]) + FACADE.ux * out)
    for (let i = 0; i <= STEPS; i += 1) index.push(first, first + i + 1, first + i + 2)
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)).setIndex(index)
}

async function build({ scene, camera, renderer, materials, shared, warm, rest, evenly }: Host): Promise<Porch> {
  let since = performance.now()
  const breathe = async (): Promise<void> => { if (performance.now() - since > 6) { await rest(); since = performance.now() } }
  const { monument } = materials, group = new THREE.Group()
  const stop = new THREE.Mesh(seal(), new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false }))
  stop.matrixAutoUpdate = false
  // Before all that is still to be written of the city or of the theatre: whoever asks for something else stands aside, or it would be at the end of their line.
  const write = (what: THREE.Object3D): Promise<void> => Press.for(renderer).send(() => writeShaders({ renderer, camera, rest, together: () => 4 }, what, scene))
  /**
   * The shaders before the stone, on a chip of it: the long one takes a third of a second to write and stops the picture as it is met,
   * and that way it is met on its own, as one sets off, and not halfway there.
   */
  const ahead = async (): Promise<void> => {
    const first = new THREE.Group(), speck = mason()
    speck.quad([0, -1, 0], [0.1, -1, 0], [0.1, -0.9, 0], [0, -0.9, 0], CHIP)
    const chip = raise(speck.carve(), monument)
    first.add(chip, stop)
    try { await write(first); await warm(first, true) } finally { chip.geometry.dispose() }
  }
  const met = evenly ? ahead() : null
  met?.catch(() => {})
  // The long shader has the leaves of the hedges in it, and they would go to the card with the first thing it draws: now, that nothing moves yet.
  if (evenly && shared.uLeaves.value) { renderer.initTexture(shared.uLeaves.value); await rest() }
  const { bays, w, gate, door } = PORCH, still = mason(), sides = [-1, 1] as const
  for (const u of bays) {
    through(still, u, 0)
    await breathe()
    if (u) for (const s of sides) {
      doorLeaf(still, u + s * door, s === 1 ? -1 : 1, DOORS + 0.05)
      gateLeaf(still, u + (s * w) / 2, s === 1 ? -1 : 1, gate)
      await breathe()
    }
  }
  // Nothing here is seen through: the scrolls of the iron are cut one by one, and the hall is painted on the glass. The shader of
  // what has holes would have made the card draw all that is behind each piece, and whoever stood before the doors saw five pictures a second.
  const walls = raise(still.carve(), monument), floor = raise(await square(mason(), breathe), monument), gates: Leaf[] = [], doors: Leaf[] = []
  // The river asks for every box when the window grows, and by then the card has the only copy.
  for (const { geometry } of [walls, floor]) geometry.computeBoundingBox()
  await breathe()
  for (const s of sides) {
    gates.push(leaf(monument, (s * w) / 2, gate, s, (m) => gateLeaf(m, (s * w) / 2, s === 1 ? -1 : 1, gate)))
    doors.push(leaf(monument, s * door, DOORS + 0.05, s, (m) => doorLeaf(m, s * door, s === 1 ? -1 : 1, DOORS + 0.05)))
    await breathe()
  }
  group.add(floor, walls, ...[...gates, ...doors].map(({ mesh }) => mesh), stop)
  // Only the solids: a group with an order of its own would go before everything, and Monteagudo has to be first.
  for (const one of group.children) one.renderOrder = one === stop ? -1 : -2

  await (met ?? write(group))
  await warm(group, true)
  scene.add(group)
  return {
    open(gated, doored) {
      for (const one of gates) one.turn(gated * 1.5)
      for (const one of doors) one.turn(doored * 1.52)
    },
  }
}

const standing = new WeakMap<THREE.Scene, Promise<Porch>>()
/** The one there is, or a new one. It is the city's from then on, and goes with it. */
export async function porchOf(host: Host): Promise<Porch> {
  for (let known = standing.get(host.scene); known; known = standing.get(host.scene)) {
    try { return await known } catch { if (standing.get(host.scene) === known) standing.delete(host.scene) }
  }
  const made = build(host)
  standing.set(host.scene, made)
  return made
}
