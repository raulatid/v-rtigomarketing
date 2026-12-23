/** The city's fixed pieces: tiles, cathedral, river with its bridges, sky and snowfall. */
import * as THREE from 'three'
import { Mason } from './landmarks/mason'
import { stand } from './landmarks/raise'
import { CROSSINGS, crossed, pond, shores, UPPER_WATER, WEIR } from './landmarks/riverside'
import type { CityData, Mesh } from './cityWorker'
import { type CityIndex, WATER_LEVEL } from './format'
import { buildJets } from './jets'
import type { Materials } from './materials'
import { buildRooftops } from './rooftops'
import { onlySeen } from './seen'
import { nextPicture, writeShaders } from './shaders'
import { handOver } from './shape'

const EYE = new THREE.Vector3()

/** All that a wall or a roof is, from wherever; and of the ground, the kerbs only from here on: from further they are less than half a pixel. */
const WHOLE = [Infinity], LEVEL = [Infinity, 300]

/** `rooftops`: what stands on the roofs, that is not told from afar and may come later. */
export function buildTiles(data: CityData, materials: Materials, small: boolean): { group: THREE.Group; rooftops: THREE.Group; street: Street } {
  const group = new THREE.Group(), rooftops = new THREE.Group(), street: Street = { wanted: false, asked: false, ready: false, plain: false }
  for (const tile of data.tiles) {
    const from = group.children.length
    // Both of the programs seen from the air have to be on the card from the start.
    if (tile.walls) group.add(onlySeen(shared(meshOf(tile.walls, group.children.length ? materials.distantWall : materials.farWall), materials, street), () => WHOLE))
    if (tile.roofs) group.add(onlySeen(meshOf(tile.roofs, materials.roof), () => WHOLE))
    for (const mesh of group.children.slice(from)) handOver((mesh as THREE.Mesh).geometry)
    if (tile.roofs) rooftops.add(buildRooftops(tile.roofs, materials.rooftop, !small))
    tile.walls = tile.roofs = null
    // The ground is read again, by whoever sets the pavements' furniture on it.
    if (tile.ground) {
      const mesh = meshOf(tile.ground, materials.farGround, 1), { boundingBox } = mesh.geometry
      mesh.onBeforeRender = (_, __, camera) => {
        const off = boundingBox!.distanceToPoint(EYE.setFromMatrixPosition(camera.matrixWorld))
        // From this far nothing of what the short half of the shader leaves out was being drawn.
        mesh.material = off > 90 || !materials.beside.ready ? materials.farGround : materials.ground
      }
      group.add(onlySeen(mesh, () => LEVEL))
    }
  }
  return { group, rooftops, street }
}

/**
 * How many metres of wall a pixel takes where the streets change of program. Beside them, the one with everything in it, which
 * costs a third more in every wall it draws; from there on, the one without what only the pavement shows; and at last, when an
 * awning is less than a pixel, the one without anything that hangs from a front.
 */
const BESIDE = 0.015, AFAR = 0.22
/** Most roofs are no higher: a tower over them does not bring its whole tile near. */
const ROOFS = 20
/**
 * `wanted`: somebody goes about down there. The long program takes a second to be ready the first time it draws, and from
 * the air, or on the way to a door, nobody tells it from the next. `plain`: this device is better off with the shortest.
 */
export interface Street { wanted: boolean; asked: boolean; ready: boolean; plain: boolean }
/** Each tile looks where it is seen from as it is drawn, and the next picture has it right. */
function shared(mesh: THREE.Mesh, { wall, farWall, distantWall }: Materials, street: Street): THREE.Mesh {
  const { min, max } = mesh.geometry.boundingBox!, height = wall.uniforms.uHeight as { value: number }, at = new THREE.Vector3()
  mesh.onBeforeRender = (renderer, scene, camera) => {
    // The river's own eye takes them as they are.
    if (!camera.layers.isEnabled(0)) return
    const { x, y, z } = at.setFromMatrixPosition(camera.matrixWorld)
    const off = Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(y - Math.min(max.y, ROOFS), 0), Math.max(min.z - z, 0, z - max.z))
    const px = (off * 2) / (height.value * camera.projectionMatrix.elements[5]!)
    if (street.wanted && px < BESIDE * 3 && !street.asked) {
      // The long program is for whoever comes down to the street: it is asked for on the way, and nobody waits for it.
      street.asked = true
      setTimeout(() => void renderer.compileAsync(new THREE.Mesh(mesh.geometry, wall), camera, scene as THREE.Scene).then(() => { street.ready = true }))
    }
    mesh.material = street.wanted && px < BESIDE && street.ready ? wall : px < AFAR && !street.plain ? farWall : distantWall
  }
  return mesh
}

function meshOf(source: Mesh, material: THREE.Material, order = 0): THREE.Mesh {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(source.position, 3))
  geometry.setAttribute('aInfo', new THREE.BufferAttribute(source.info, 4))
  if (source.run) geometry.setAttribute('aRun', new THREE.BufferAttribute(source.run, 2))
  if (source.tint) geometry.setAttribute('aTint', new THREE.BufferAttribute(source.tint, 4))
  if (source.normal) geometry.setAttribute('normal', new THREE.BufferAttribute(source.normal, 4, true))
  geometry.setIndex(new THREE.BufferAttribute(source.index, 1))
  const [x0, y0, z0, x1, y1, z1] = source.bounds
  geometry.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere())
  const mesh = still(new THREE.Mesh(geometry, material), order)
  mesh.userData.blocks = source.blocks
  return mesh
}

function still<T extends THREE.Object3D>(object: T, order = 0): T {
  object.matrixAutoUpdate = false
  object.renderOrder = order
  return object
}

type Line = readonly (readonly [number, number])[]
export const within = (polygons: readonly Line[], x: number, z: number): boolean => polygons.some((polygon) => {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i]!, b = polygon[j]!
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit
  }
  return hit
})

/** The layer of what the river's reflection shows. */
export const MIRROR = 1

/** Draws the banks upside down for the water to use. Before the picture, never in the middle of it. */
export type Reflect = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, able: boolean) => void

/** Water between its banks: the river on two levels with the weir between them, the race of the mills, and the ponds of the parks. */
/** `banks`: reeds and fountains, that may come later. */
export function buildRiver(index: CityIndex, materials: Materials): { group: THREE.Group; banks: () => THREE.Group; reflect: Reflect } {
  const group = new THREE.Group()
  /** `[x, y, z, across, down, foam]` for every corner of a triangle. */
  const water = (corners: readonly (readonly number[])[], mirrors: boolean): THREE.Mesh => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((c) => c.slice(0, 3)), 3))
    geometry.setAttribute('aBank', new THREE.Float32BufferAttribute(corners.flatMap((c) => [...c.slice(3), mirrors ? 1 : 0]), 4))
    const mesh = still(new THREE.Mesh(geometry, materials.water))
    group.add(mesh)
    return mesh
  }
  const sheet = (ring: Line, y: number, mirrors: boolean): THREE.Mesh => {
    const contour = ring.map(([x, z]) => new THREE.Vector2(x, z))
    return water(THREE.ShapeUtils.triangulateShape(contour, []).flat().map((i) => [contour[i]!.x, y, contour[i]!.y, 0, 0, 0]), mirrors)
  }
  const stone = (draw: (m: Mason) => void): void => {
    const mason = new Mason()
    draw(mason)
    group.add(stand(mason.carve(), materials))
  }
  const isDeck = (x: number, z: number): boolean => crossed(x, z) || within(index.decks, x, z)
  // What grows on the islet of the mast; the banks add theirs.
  const river = index.river[0]!, reeds: (readonly [number, number, number])[] = Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 1) / 22), x = Math.cos(a) * r * 13, z = Math.sin(a) * r * 6; return [-425 + x * 0.87 - z * 0.49, UPPER_WATER + 0.25 + (1 - r) * 0.8, 243.8 - x * 0.49 - z * 0.87] })

  // The river, cut in two along the crest.
  const ring = river.slice(0, -1), near = (p: readonly [number, number]): number => ring.reduce((best, q, i) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(ring[best]![0] - p[0], ring[best]![1] - p[1]) ? i : best), 0)
  const north = near(WEIR[0]!), south = near(WEIR[WEIR.length - 1]!), crest = WEIR.slice(1, -1)
  const upper = [...ring.slice(north, south + 1), ...[...crest].reverse()], lower = [...ring.slice(0, north + 1), ...crest, ...ring.slice(south)]
  const mirrored = sheet(lower, WATER_LEVEL, true)
  sheet(upper, UPPER_WATER, true)
  water(weir(), true)
  water(spout(), false)
  const reflect = mirror(mirrored, materials, river)

  for (const shape of index.river) {
    const open = shape.slice(0, -1)
    if (shape === river || open.some(([x, z]) => river.some((q) => Math.hypot(q[0] - x, q[1] - z) < 25))) {
      if (shape !== river) sheet(open, WATER_LEVEL, false)
      for (const shore of shores(open, isDeck)) {
        stone((m) => shore.draw(m))
        reeds.push(...shore.reeds)
      }
      continue
    }
    // A pond in a park: a kerb, and water within reach of the hand.
    sheet(open, -0.42, false)
    stone((m) => pond(m, open, index.decks.filter((deck) => deck.some(([x, z]) => within([open], x, z)))))
  }
  for (const draw of CROSSINGS) stone(draw)
  return { group, banks: () => new THREE.Group().add(buildJets(index.fountains, materials), thicket(reeds, materials)), reflect }
}

/** The apron of the weir: a smooth lip, white water on the slope, and foam that dies away below. */
function weir(): number[][] {
  const steps = [[-0.6, 0, 0], [0, 0.03, 0.12], [0.9, -0.1, 0.45], [2.6, -0.75, 0.8], [4.6, -1.335, 1], [7, -1.335, 0.8], [13, -1.335, 0]] as const
  const rows = WEIR.map((p, i) => {
    const a = WEIR[Math.max(0, i - 1)]!, b = WEIR[Math.min(WEIR.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // Little more than wet stone by the south bank, where the lip stands higher.
    const flow = Math.min(1, 1.25 - i * 0.11)
    return steps.map(([out, y, foam]) => [p[0] + ((b[1] - a[1]) / l) * out, UPPER_WATER + y + 0.02, p[1] - ((b[0] - a[0]) / l) * out, i * 5.5, out, foam * flow])
  })
  const corners: number[][] = []
  for (let i = 0; i + 1 < rows.length; i += 1) for (let k = 0; k + 1 < steps.length; k += 1) {
    const [a, b, c, d] = [rows[i]![k]!, rows[i]![k + 1]!, rows[i + 1]![k + 1]!, rows[i + 1]![k]!]
    corners.push(a, b, c, a, c, d)
  }
  return corners
}
/** What the sardine spits: two crossed ribbons that the shader frays. */
function spout(): number[][] {
  const corners: number[][] = [], at = (t: number, dy: number, dz: number): number[] => [-189.4 - 9.5 * t, WATER_LEVEL + 1.95 + 5.2 * t - 7.15 * t * t + dy, 198.9 - 1.2 * t + dz, dy + dz, t * 11, 2]
  for (let i = 0; i < 14; i += 1) {
    const t0 = i / 14, t1 = (i + 1) / 14, w0 = 0.05 + t0 * 0.3, w1 = 0.05 + t1 * 0.3
    for (const [y, z] of [[1, 0], [0, 1]] as const) {
      const a = at(t0, -w0 * y, -w0 * z), b = at(t1, -w1 * y, -w1 * z), c = at(t1, w1 * y, w1 * z), d = at(t0, w0 * y, w0 * z)
      corners.push(a, b, c, a, c, d)
    }
  }
  return corners
}

/** Tufts of cane and oleander where the lower walk meets the water. */
function thicket(spots: readonly (readonly [number, number, number])[], materials: Materials): THREE.InstancedMesh {
  const position: number[] = [], out: number[] = [], cell: number[] = [], card: number[] = []
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.39996, r = 0.35 + 0.1 * i, w = 1.3, h = 1.5 + (i % 3) * 0.35, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.7
    for (const [cx, cy] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]] as const) {
      position.push(x + (Math.cos(a * 1.7) * cx * w) / 2, cy * h, z + (Math.sin(a * 1.7) * cx * w) / 2)
      out.push(Math.cos(a) * 0.8, cy * 0.45 - 0.1, Math.sin(a) * 0.8)
      // The cypress and the plane tree of the leaves' atlas.
      cell.push((((i % 3 ? 2 : 1) + 0.5) + cx * 0.49) / 4, (i % 2) * 0.5 + 0.25 + (cy - 0.5) * 0.49)
      card.push((i * 0.37) % 1, 0)
    }
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, values, size] of [['position', position, 3], ['aOut', out, 3], ['aCell', cell, 2], ['aCard', card, 2]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
  const mesh = still(new THREE.InstancedMesh(geometry, materials.leaf, spots.length)), place = new THREE.Object3D()
  spots.forEach(([x, y, z], i) => {
    const seed = (i * 0.618) % 1
    place.position.set(x + Math.sin(i * 7.1) * 1.2, y, z + Math.cos(i * 5.3) * 0.4)
    place.rotation.y = seed * 6.28
    place.scale.setScalar(0.65 + 0.7 * seed)
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
  })
  return mesh
}

/**
 * The lit city again, seen from under the water's surface: what stands or
 * shines on the banks and nothing else, small, and only when the eye can see
 * the river. `WATER_FRAGMENT` breaks it into ripples.
 *
 * It goes before the picture and not from the water's `onBeforeRender`: changing target halfway makes a tiled GPU, a
 * Mac's or any phone's, store and load the whole screen. On an M1 it is worth a third of a millisecond, no more.
 */
function mirror(surface: THREE.Mesh, materials: Materials, ring: Line): Reflect {
  const target = new THREE.WebGLRenderTarget(640, 400, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const uniforms = Object.assign(materials.water.uniforms, { uMirror: { value: target.texture }, uMirrorFrom: { value: new THREE.Matrix4() }, uMirrorTo: { value: new THREE.Vector3() } })
  materials.water.addEventListener('dispose', () => target.dispose())
  const shown = new Set<THREE.Material>([materials.wall, materials.farWall, materials.distantWall, materials.monument, materials.monumentFar, materials.bulb, materials.leaf])
  const box = new THREE.Box3()
  const eye = new THREE.PerspectiveCamera(), size = new THREE.Vector2(), at = new THREE.Vector3(), gaze = new THREE.Vector3()
  eye.layers.set(MIRROR)
  const clear = new THREE.Color(), height = materials.water.uniforms.uHeight as { value: number }
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), last = new THREE.Vector3(Infinity, 0, 0), looked = new THREE.Vector3()
  let ready = false, asked = false, rested = false
  surface.geometry.computeBoundingSphere()
  const fromBank = (x: number, z: number): number => Math.min(...ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length]!, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
  }))
  return (renderer, scene, camera, able) => {
    // Who has little to spare makes do with the lamps the shader finds by itself, as in a small window.
    if (!able) { uniforms.uMirrorTo.value.z = 0; return }
    if (!frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsObject(surface)) return
    renderer.getDrawingBufferSize(size)
    if (size.x < 900) { uniforms.uMirrorTo.value.z = 0; return }
    const before = renderer.getRenderTarget()
    if (!asked) {
      // These same shaders, written for a buffer instead of the screen: built aside, while the water makes do without.
      asked = true
      const staff = new THREE.Group()
      scene.traverse((object) => {
        const { material, geometry } = object as THREE.Mesh
        if (!material || Array.isArray(material) || (!shown.has(material) && !object.userData.mirrored)) return
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        // Low houses hide behind the first row; only a tower shows from streets away.
        const { min, max } = object.userData.mirrored ? box.copy(geometry.boundingBox!).applyMatrix4(object.matrixWorld) : geometry.boundingBox!
        if (object.frustumCulled && fromBank((min.x + max.x) / 2, (min.z + max.z) / 2) > 40 + Math.hypot(max.x - min.x, max.z - min.z) / 2 + max.y * 1.8) return
        object.layers.enable(MIRROR)
        staff.children.push(object)
        for (const kin of [[materials.wall, materials.farWall, materials.distantWall], [materials.monument, materials.monumentFar]]) {
          if (kin.includes(material as THREE.ShaderMaterial)) for (const other of kin) if (other !== material) staff.children.push(new THREE.Mesh(geometry, other))
        }
      })
      void writeShaders({ renderer, camera, rest: nextPicture }, staff, staff, target).then(() => { ready = true })
    }
    camera.getWorldPosition(at)
    // From street level only its edge shows any water: the walls hide the rest.
    // Down in the channel there is no wall in between, however wide the river.
    if (!ready || (at.y > -0.5 && fromBank(at.x, at.z) > 12 + Math.max(0, at.y) * 9)) { uniforms.uMirrorTo.value.z = 0; return }
    // Ripples hide a reflection one frame old, and the shader looks it up from where it was drawn.
    camera.getWorldDirection(gaze)
    rested = !rested && at.distanceToSquared(last) < 2.5 && gaze.dot(looked) > 0.9995
    if (rested) return
    last.copy(at)
    looked.copy(gaze)
    const width = Math.round(Math.min(720, size.x * 0.42)), tall = Math.round((width * size.y) / size.x)
    if (target.width !== width || target.height !== tall) target.setSize(width, tall)
    eye.up.set(0, 1, 0).transformDirection(camera.matrixWorld)
    eye.up.y *= -1
    eye.position.set(at.x, 2 * WATER_LEVEL - at.y, at.z)
    eye.lookAt(at.x + gaze.x, eye.position.y - gaze.y, at.z + gaze.z)
    eye.fov = camera.fov
    eye.aspect = camera.aspect
    eye.near = 0.5
    eye.far = 900
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    uniforms.uMirrorFrom.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
    uniforms.uMirrorTo.value.set(eye.projectionMatrix.elements[0]!, eye.projectionMatrix.elements[5]!, Math.min(1, uniforms.uMirrorTo.value.z + 0.12))
    const alpha = renderer.getClearAlpha(), pixels = height.value, moves = scene.matrixWorldAutoUpdate
    renderer.getClearColor(clear)
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(target)
    renderer.state.buffers.depth.setMask(true)
    renderer.clear()
    height.value = tall
    scene.matrixWorldAutoUpdate = false
    renderer.render(scene, eye)
    scene.matrixWorldAutoUpdate = moves
    height.value = pixels
    renderer.setClearColor(clear, alpha)
    renderer.setRenderTarget(before)
  }
}

export function buildSky(materials: Materials): THREE.Mesh {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, 3, -1, 1, -1, 3, 1], 3))
  const mesh = still(new THREE.Mesh(geometry, materials.sky), 5)
  mesh.frustumCulled = false
  return mesh
}

/** A box of flakes that goes where the eye goes: each one leaves by a side and comes in by the other. */
export function buildSnowfall(materials: Materials, size: number, count: number): THREE.Points {
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < seeds.length; i += 1) seeds[i] = Math.random()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  const points = still(new THREE.Points(geometry, materials.snow(new THREE.Vector3(size, size * 0.7, size))), 20)
  points.frustumCulled = false
  return points
}
