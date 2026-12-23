/**
 * What the rider sees of themself: the scooter's handlebar and deck, a marinera
 * in the left glove and a bottle of beer in its holder. Drawn after the city,
 * with a camera of its own at the origin.
 */
import * as THREE from 'three'
import { ball, box, lathe, part, rod, seeded, tube, weld, type Placed } from './shape'

type Rgb = readonly [number, number, number]
type P3 = readonly [number, number, number]
const BLACK: Rgb = [0.018, 0.018, 0.02], METAL: Rgb = [0.075, 0.08, 0.085], WOOL: Rgb = [0.085, 0.09, 0.105], COAT: Rgb = [0.03, 0.045, 0.085]
/** How many mouthfuls there are in a marinera. */
const BITES = 5
const BITE_TIME = 1.15, SIP_TIME = 2.6

const GRIP = new THREE.Vector3(0.245, -0.36, -0.55)
const HOLDER = new THREE.Vector3(0.105, -0.375, -0.6)
const FOOD = new THREE.Vector3(-0.175, -0.222, -0.47)

function finish(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const packed = geometry.getAttribute('aColor'), colours = new Float32Array(packed.count * 3)
  for (let i = 0; i < packed.count; i += 1) colours.set([packed.getX(i), packed.getY(i), packed.getZ(i)], i * 3)
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3))
  geometry.deleteAttribute('aColor')
  return geometry
}

export function createRider() {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(60, 1, 0.02, 6)
  camera.rotation.order = 'YXZ'
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 })
  const hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 })
  const food = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0 })
  knit(cloth)
  const sky = new THREE.HemisphereLight(0x8fb0e8, 0x6b5138, 1.1)
  const lamp = new THREE.DirectionalLight(0xffc489, 1.6)
  lamp.position.set(-0.6, 1.2, 0.5)
  const ahead = new THREE.DirectionalLight(0xfff0dd, 0.5)
  ahead.position.set(0.3, 0.5, -1)
  scene.add(sky, lamp, ahead)

  // --- Scooter ---------------------------------------------------------------------------
  const scooter = new THREE.Group(), bar = new THREE.Group()
  scooter.add(bar)
  bar.position.set(0, -0.36, -0.55)
  bar.add(new THREE.Mesh(finish(weld([
    part(rod(0.0115, 0.0115, 0.36, 12), METAL, { turn: [0, 0, Math.PI / 2] }),
    ...([-1, 1] as const).flatMap((s) => [
      part(rod(0.0165, 0.0165, 0.125, 14), BLACK, { at: [s * 0.245, 0, 0], turn: [0, 0, Math.PI / 2] }),
      ...[0, 1, 2, 3, 4, 5].map((i) => part(new THREE.TorusGeometry(0.0168, 0.0016, 5, 14), BLACK, { at: [s * (0.195 + i * 0.02), 0, 0], turn: [0, Math.PI / 2, 0] })),
      part(rod(0.019, 0.019, 0.006, 14), METAL, { at: [s * 0.309, 0, 0], turn: [0, 0, Math.PI / 2] }),
      part(box(0.026, 0.024, 0.03), BLACK, { at: [s * 0.165, 0, -0.008] }),
      part(tube([[s * 0.165, -0.004, -0.02], [s * 0.19, -0.012, -0.05], [s * 0.25, -0.016, -0.056], [s * 0.29, -0.014, -0.05]], 0.0042, 14, 6), METAL),
      part(tube([[s * 0.16, -0.01, -0.02], [s * 0.12, -0.06, -0.06], [s * 0.03, -0.12, -0.05]], 0.0026, 12, 5), BLACK),
    ]),
    // The bell, on the left.
    part(new THREE.SphereGeometry(0.02, 14, 8, 0, 6.283, 0, 1.6), [0.4, 0.4, 0.42], { at: [-0.128, 0.013, 0] }),
    // Console and stem.
    part(box(0.082, 0.03, 0.1), BLACK, { at: [0, 0.012, 0], turn: [0.35, 0, 0] }),
    part(rod(0.022, 0.026, 1.0, 14), BLACK, { at: [0, -0.47, -0.09], turn: [0.17, 0, 0] }),
    part(rod(0.024, 0.027, 0.035, 14), METAL, { at: [0, -0.1, -0.02], turn: [Math.PI / 2 + 0.17, 0, 0] }),
    part(rod(0.03, 0.03, 0.05, 14), METAL, { at: [0, -0.72, -0.135], turn: [0.17, 0, 0] }),
    // Front wheel and its mudguard.
    part(new THREE.TorusGeometry(0.088, 0.024, 10, 26), BLACK, { at: [0, -1.18, -0.24], turn: [0, Math.PI / 2, 0] }),
    part(rod(0.05, 0.05, 0.045, 18), METAL, { at: [0, -1.18, -0.24], turn: [0, 0, Math.PI / 2] }),
    part(new THREE.TorusGeometry(0.122, 0.02, 4, 18, 2.1), BLACK, { at: [0, -1.18, -0.24], turn: [0, Math.PI / 2, 0], scale: [1, 1, 1.5] }),
    part(box(0.014, 0.17, 0.03), METAL, { at: [-0.04, -1.1, -0.225] }), part(box(0.014, 0.17, 0.03), METAL, { at: [0.04, -1.1, -0.225] }),
    // The bottle's ring, clamped to the bar.
    part(new THREE.TorusGeometry(0.034, 0.0038, 6, 24), METAL, { at: [HOLDER.x, 0.068, HOLDER.z + 0.55], turn: [Math.PI / 2, 0, 0] }),
    part(new THREE.TorusGeometry(0.034, 0.0038, 6, 24), METAL, { at: [HOLDER.x, -0.021, HOLDER.z + 0.55], turn: [Math.PI / 2, 0, 0] }),
    part(rod(0.034, 0.034, 0.006, 18), METAL, { at: [HOLDER.x, -0.038, HOLDER.z + 0.55] }),
    ...[0.05, 3.09, 4.7].map((a) => part(box(0.006, 0.108, 0.003), METAL, { at: [HOLDER.x + Math.cos(a) * 0.034, 0.015, HOLDER.z + 0.55 + Math.sin(a) * 0.034], turn: [0, -a + Math.PI / 2, 0] })),
    part(box(0.02, 0.014, 0.05), METAL, { at: [HOLDER.x, 0, HOLDER.z + 0.575] }),
  ])), hard))
  scooter.add(new THREE.Mesh(finish(weld([
    part(box(0.155, 0.045, 0.62), BLACK, { at: [0, -1.53, -0.28] }),
    part(box(0.145, 0.004, 0.56), [0.03, 0.03, 0.032], { at: [0, -1.505, -0.27] }),
    part(box(0.05, 0.05, 0.24), BLACK, { at: [0, -1.49, -0.64], turn: [0.6, 0, 0] }),
    ...([[-0.035, -0.44, 0.06], [0.04, -0.16, -0.12]] as const).flatMap(([x, z, turn]) => shoe(x, z, turn)),
  ])), hard))
  scene.add(scooter)

  const dash = document.createElement('canvas')
  dash.width = 128
  dash.height = 160
  const dashTexture = new THREE.CanvasTexture(dash)
  dashTexture.colorSpace = THREE.SRGBColorSpace
  const screen_ = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.082), new THREE.MeshBasicMaterial({ map: dashTexture }))
  screen_.position.set(0, 0.0285, 0.0055)
  screen_.rotation.x = -Math.PI / 2 + 0.35
  bar.add(screen_)

  // --- Hands ------------------------------------------------------------------------------------
  const right = new THREE.Group()
  right.add(new THREE.Mesh(gripHand(), cloth))
  const left = new THREE.Group()
  left.add(new THREE.Mesh(plateHand(), cloth))
  const marinera = new THREE.Mesh(marineraGeometry(), food)
  const whole = marinera.geometry.getAttribute('position').count
  marinera.position.set(-0.004, 0.008, -0.016)
  marinera.rotation.set(0.1, 1.02, 0.06)
  marinera.scale.setScalar(1.12)
  left.add(marinera)
  const bottle = beer()
  scene.add(right, left, bottle)

  let bites = 0, biting = -1, sipping = -1, shown = -1, sway = 0
  const mouth = new THREE.Vector3(-0.02, -0.075, -0.17)
  const smooth = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
  const spare = new THREE.Vector3()

  return {
    scene, camera,
    bite(): void { if (biting < 0 && sipping < 0) biting = 0 },
    sip(): void { if (sipping < 0 && biting < 0) sipping = 0 },
    get busy(): boolean { return biting >= 0 || sipping >= 0 },
    /** `speed` in m/s, `steer` and `throttle` -1..1, lamplight at the rider (linear rgb) and how much sky. */
    update(step: number, seconds: number, speed: number, steer: number, light: readonly [number, number, number], rough: number): void {
      sway += step * (2 + Math.abs(speed) * 1.6)
      const shake = Math.min(1, Math.abs(speed) / 7) * (0.0016 + rough * 0.004)
      const bob = Math.sin(sway * 2.3) * shake + Math.sin(sway * 5.1) * shake * 0.6
      const breath = Math.sin(seconds * 1.5) * 0.0022
      bar.rotation.y = steer * 0.32
      scooter.position.y = bob
      const swing = (at: THREE.Vector3): THREE.Vector3 => spare.copy(at).sub(bar.position).applyAxisAngle(UP, bar.rotation.y).add(bar.position)

      // Eating: up to the mouth, a tear, and back; the last mouthful brings another from below.
      let up = 0, below = 0
      if (biting >= 0) {
        const before = biting
        biting += step / BITE_TIME
        if (before < 0.42 && biting >= 0.42) bites += 1
        up = smooth(biting / 0.36) * (1 - smooth((biting - 0.5) / 0.36))
        if (bites >= BITES) {
          below = smooth((biting - 0.62) / 0.2) * (1 - smooth((biting - 1.05) / 0.35))
          if (biting > 1.02) bites = 0
          if (biting >= 1.4) biting = -1
        } else if (biting >= 1) biting = -1
        if (bites === 0 && biting > 0.6) { below = 1 - smooth((biting - 1.05) / 0.33) }
      }
      marinera.geometry.setDrawRange(0, Math.floor((whole / 3) * (1 - bites / BITES)) * 3)
      left.position.copy(FOOD)
      left.position.y += breath + bob * 0.7 - below * 0.3
      left.position.lerp(mouth, up * 0.86)
      left.rotation.set(0.62 - up * 0.5 + Math.sin(sway * 1.7) * shake * 3, 0.12 + up * 0.5, 0.05 + steer * 0.05)

      // Drinking: hand to the bottle, bottle to the mouth, and all of it back.
      let reach = 0, lift = 0
      if (sipping >= 0) {
        sipping += step / SIP_TIME
        reach = smooth(sipping / 0.14) * (1 - smooth((sipping - 0.86) / 0.14))
        lift = smooth((sipping - 0.14) / 0.24) * (1 - smooth((sipping - 0.64) / 0.22))
        if (sipping >= 1) sipping = -1
      }
      const held = swing(HOLDER).clone()
      held.y += bob
      bottle.position.copy(held)
      bottle.position.y -= 0.02
      bottle.rotation.set(0, bar.rotation.y - 0.12, 0)
      if (lift > 0) {
        bottle.position.lerp(DRINK, lift)
        bottle.rotation.set(lift * 1.22, bar.rotation.y - 0.12, -lift * 0.1)
      }
      const grip = swing(GRIP).clone()
      grip.y += bob
      const hold = HAND_ON_BOTTLE.clone().applyEuler(bottle.rotation).add(bottle.position)
      right.position.copy(grip).lerp(hold, reach)
      right.rotation.set(-reach * 0.35 + lift * 0.95, bar.rotation.y + reach * 0.25, reach * 1.42)

      const [r, g, b] = light
      const most = Math.max(r, g, b, 0.02)
      lamp.color.setRGB(r / most, g / most, b / most)
      lamp.intensity = 0.55 + most * 3.4
      sky.intensity = 0.75 + most * 0.5

      const kmh = Math.round(Math.abs(speed) * 3.6)
      if (kmh !== shown) {
        shown = kmh
        paintDash(dash, kmh)
        dashTexture.needsUpdate = true
      }
    },
    light(texture: THREE.Texture): void { scene.environment = texture; scene.environmentIntensity = 0.55 },
  }
}
export type Rider = ReturnType<typeof createRider>

const UP = new THREE.Vector3(0, 1, 0)
const DRINK = new THREE.Vector3(0.03, -0.235, -0.255)
const HAND_ON_BOTTLE = new THREE.Vector3(0.012, 0.065, 0.004)

function shoe(x: number, z: number, turn: number): THREE.BufferGeometry[] {
  const place = (at: P3, scale: P3): Placed => ({ at: [x + at[0], -1.505 + at[1], z + at[2]], turn: [0, turn, 0], scale })
  return [
    part(ball(0.05, 14, 10), [0.10, 0.05, 0.025], place([0, 0.035, -0.075], [0.92, 0.8, 1.55])),
    part(ball(0.05, 14, 10), [0.10, 0.05, 0.025], place([0, 0.045, 0.045], [0.85, 1.05, 1.5])),
    part(box(0.088, 0.018, 0.27), BLACK, place([0, 0.01, -0.015], [1, 1, 1])),
    part(rod(0.05, 0.06, 0.36, 12), [0.03, 0.04, 0.065], place([0, 0.25, 0.09], [1, 1, 1])),
  ]
}

/** Right glove closed on the grip: the bar runs along x. */
function gripHand(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 4; i += 1) {
    const x = -0.034 + i * 0.0225, reach = [0.029, 0.031, 0.03, 0.027][i]!
    parts.push(part(new THREE.TorusGeometry(reach, 0.0118, 9, 18, 3.9), WOOL, { at: [x, 0, 0], turn: [0, Math.PI / 2, 0.0], scale: [1, 1, 1] }))
  }
  parts.push(
    part(ball(0.04, 16, 12), WOOL, { at: [0, 0.018, 0.034], scale: [1.18, 0.62, 0.98], turn: [0.35, 0, 0] }),
    part(tube([[-0.045, 0.012, 0.045], [-0.06, 0.004, 0.018], [-0.055, -0.014, -0.012], [-0.04, -0.026, -0.022]], 0.0125, 12, 9), WOOL),
    part(rod(0.033, 0.037, 0.05, 16), WOOL, { at: [0.012, 0.004, 0.09], turn: [Math.PI / 2 - 0.35, 0, -0.1] }),
    part(new THREE.TorusGeometry(0.037, 0.008, 8, 20), [0.13, 0.135, 0.15], { at: [0.016, -0.004, 0.112], turn: [-0.35, 0.1, 0] }),
    part(rod(0.047, 0.066, 0.42, 18), COAT, { at: [0.055, -0.085, 0.31], turn: [Math.PI / 2 - 0.4, 0, -0.2] }),
    part(new THREE.TorusGeometry(0.046, 0.009, 8, 22), COAT, { at: [0.018, -0.008, 0.122], turn: [-0.38, 0.12, 0] }),
  )
  return finish(weld(parts))
}

/** Left glove, palm up, with the marinera across its fingers. */
function plateHand(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [part(ball(0.042, 16, 12), WOOL, { at: [-0.012, -0.028, 0.03], scale: [1.05, 0.55, 1.15] })]
  for (let i = 0; i < 4; i += 1) {
    const z = -0.043 + i * 0.0215
    parts.push(part(tube([[-0.025, -0.024, z + 0.012], [-0.052, -0.026, z], [-0.066, -0.006, z - 0.004], [-0.056, 0.016 - i * 0.002, z - 0.006]], 0.0113, 14, 9), WOOL))
  }
  parts.push(
    part(tube([[0.012, -0.026, 0.045], [0.044, -0.02, 0.028], [0.054, 0.0, 0.006], [0.043, 0.02, -0.006]], 0.0128, 14, 9), WOOL),
    part(rod(0.033, 0.036, 0.05, 16), WOOL, { at: [-0.014, -0.04, 0.085], turn: [Math.PI / 2 - 0.25, 0, 0.08] }),
    part(new THREE.TorusGeometry(0.036, 0.008, 8, 20), [0.13, 0.135, 0.15], { at: [-0.016, -0.046, 0.107], turn: [-0.25, -0.08, 0] }),
    part(new THREE.TorusGeometry(0.046, 0.009, 8, 22), COAT, { at: [-0.018, -0.05, 0.118], turn: [-0.3, -0.1, 0] }),
    part(rod(0.047, 0.066, 0.42, 18), COAT, { at: [-0.05, -0.135, 0.3], turn: [Math.PI / 2 - 0.42, 0, 0.17] }),
  )
  return finish(weld(parts))
}

/**
 * The marinera: a long looped rosquilla, Russian salad on it and an anchovy
 * over the salad. Triangles come sorted along its length, so that eating is
 * drawing fewer of them.
 */
function marineraGeometry(): THREE.BufferGeometry {
  const random = seeded(30), parts: THREE.BufferGeometry[] = []
  const loop: P3[] = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2
    return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 0.08, Math.sin(a * 3) * 0.0014, Math.sin(a) * 0.031]
  })
  const ring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop.map((p) => new THREE.Vector3(...p)), true), 84, 0.0062, 10, true)
  parts.push(toast(part(ring, [0.62, 0.32, 0.10]), random))
  parts.push(toast(part(rod(0.0055, 0.0055, 0.058, 9), [0.62, 0.32, 0.10], { turn: [Math.PI / 2, 0, 0.12] }), random))
  const salad = new THREE.SphereGeometry(1, 46, 24)
  const p = salad.getAttribute('position')
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const lump = 1 + 0.09 * Math.sin(x * 9 + z * 7) * Math.cos(z * 11 - y * 5) + 0.055 * Math.sin(x * 23 + y * 17) * Math.sin(z * 21 + x * 5)
    p.setXYZ(i, x * 0.054 * lump, 0.006 + Math.max(-0.2, y) * 0.034 * lump, z * 0.029 * lump)
  }
  salad.computeVertexNormals()
  parts.push(part(salad, [0.86, 0.72, 0.43]))
  for (let i = 0; i < 74; i += 1) {
    const a = random() * 6.283, r = Math.sqrt(random()) * 0.92, x = Math.cos(a) * r, z = Math.sin(a) * r, y = Math.sqrt(1 - r * r)
    const kind = random()
    const colour: Rgb = kind < 0.24 ? [0.78, 0.25, 0.04] : kind < 0.36 ? [0.2, 0.32, 0.06] : kind < 0.82 ? [0.92, 0.85, 0.62] : [0.62, 0.33, 0.2]
    const size = 0.0022 + random() * 0.002
    parts.push(part(kind < 0.24 || kind > 0.6 ? box(size * 1.5, size * 1.3, size * 1.5) : ball(size, 7, 5), colour, { at: [x * 0.054, 0.006 + y * 0.0335, z * 0.029], turn: [random() * 3, random() * 3, 0] }))
  }
  // The anchovy: one flat fillet, tapering, laid over the mound from end to end.
  const spine = new THREE.CatmullRomCurve3(([[-0.062, 0.016, 0.006], [-0.044, 0.031, -0.003], [-0.018, 0.0405, -0.007], [0.012, 0.041, 0.003], [0.04, 0.033, 0.007], [0.064, 0.014, -0.001]] as P3[]).map((q) => new THREE.Vector3(...q)))
  const strip = (half: number, thick: number, lift: number, colour: Rgb): void => {
    const geometry = new THREE.BoxGeometry(1, 1, 1, 44, 2, 6), q = geometry.getAttribute('position')
    for (let i = 0; i < q.count; i += 1) {
      const t = q.getX(i) + 0.5, at = spine.getPointAt(t), along = spine.getTangentAt(t)
      const side = new THREE.Vector3(-along.z, 0, along.x).normalize(), up = new THREE.Vector3().crossVectors(along, side).negate()
      const w = half * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1))), z = q.getZ(i) * 2
      const h = q.getY(i) * thick * (1 - 0.7 * z * z) + lift - Math.abs(z) * 0.0016
      at.addScaledVector(side, z * w).addScaledVector(up, h)
      q.setXYZ(i, at.x, at.y, at.z)
    }
    geometry.computeVertexNormals()
    parts.push(part(geometry, colour))
  }
  strip(0.0082, 0.0036, 0.0016, [0.17, 0.05, 0.028])
  strip(0.0026, 0.003, 0.0031, [0.36, 0.17, 0.12])
  const merged = finish(weld(parts))
  // Towards the mouth first: from the far end to the near one.
  const positions = merged.getAttribute('position'), triangles = positions.count / 3
  const order = Array.from({ length: triangles }, (_, i) => i).sort((a, b) =>
    positions.getX(b * 3) + positions.getX(b * 3 + 1) - positions.getX(a * 3) - positions.getX(a * 3 + 1))
  for (const attribute of Object.values(merged.attributes) as THREE.BufferAttribute[]) {
    const source = attribute.array.slice() as Float32Array, stride = attribute.itemSize * 3
    order.forEach((from, to) => attribute.array.set(source.subarray(from * stride, (from + 1) * stride), to * stride))
  }
  return merged
}
function toast(geometry: THREE.BufferGeometry, random: () => number): THREE.BufferGeometry {
  const colour = geometry.getAttribute('aColor'), position = geometry.getAttribute('position')
  for (let i = 0; i < colour.count; i += 1) {
    const k = 0.72 + 0.5 * (0.5 + 0.5 * Math.sin(position.getX(i) * 190 + position.getZ(i) * 260)) + 0.12 * random() - (position.getY(i) < 0 ? 0.25 : 0)
    colour.setXYZ(i, colour.getX(i) * k, colour.getY(i) * k, colour.getZ(i) * k)
  }
  return geometry
}

/** A third of a litre, foot at the origin: brown glass, round green label, green collar with its star. */
function beer(): THREE.Group {
  const group = new THREE.Group()
  const profile: [number, number][] = [[0, 0.002], [0.024, 0], [0.0295, 0.004], [0.0302, 0.012], [0.0302, 0.112], [0.0285, 0.13], [0.0215, 0.152], [0.0158, 0.172], [0.0136, 0.196], [0.0128, 0.214], [0.0136, 0.2155], [0.0142, 0.219], [0.0136, 0.2225], [0.0126, 0.224], [0.0126, 0.2285]]
  const glass = new THREE.MeshStandardMaterial({ color: 0x5a2204, roughness: 0.07, metalness: 0, transparent: true, opacity: 0.9, envMapIntensity: 2.6 })
  group.add(new THREE.Mesh(lathe(profile, 40), glass))
  const label = new THREE.MeshStandardMaterial({ map: paintLabel(), roughness: 0.38, metalness: 0.05, transparent: true })
  const front = new THREE.CylinderGeometry(0.0306, 0.0306, 0.066, 30, 1, true, -1.08, 2.16)
  front.translate(0, 0.061, 0)
  group.add(new THREE.Mesh(front, label))
  const collar = new THREE.MeshStandardMaterial({ map: paintCollar(), roughness: 0.4, metalness: 0.05 })
  const neck = new THREE.CylinderGeometry(0.0137, 0.0172, 0.04, 30, 1, true)
  neck.translate(0, 0.188, 0)
  neck.rotateY(Math.PI)
  group.add(new THREE.Mesh(neck, collar))
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.0112, 0.0112, 0.004, 18), new THREE.MeshStandardMaterial({ color: 0x1c0a02, roughness: 0.3 }))
  foam.position.y = 0.2272
  group.add(foam)
  return group
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath()
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, reach = i % 2 ? r * 0.42 : r
    g.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach)
  }
  g.closePath()
}
function textureOf(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
function paintLabel(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')!
  const disc = (r: number, colour: string): void => { g.fillStyle = colour; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill() }
  disc(252, '#c9a227'); disc(245, '#0c4a2b'); disc(196, '#d8c98a'); disc(193, '#0a5a33')
  g.fillStyle = '#f4f1e4'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 30px Futura, "Century Gothic", Arial, sans-serif'
  const ring = 'CERVEZA · MURCIA · DESDE 1963'
  ;[...ring].forEach((letter, i) => {
    const a = (i - (ring.length - 1) / 2) * 0.128
    g.save()
    g.translate(256 + Math.sin(a) * 219, 256 - Math.cos(a) * 219)
    g.rotate(a)
    g.fillText(letter, 0, 0)
    g.restore()
  })
  star(g, 256, 150, 62)
  g.strokeStyle = '#e2b93b'
  g.lineWidth = 11
  g.lineJoin = 'round'
  g.stroke()
  g.fillStyle = '#0c4a2b'
  g.fillRect(20, 222, 472, 88)
  g.fillStyle = '#d8c98a'
  g.fillRect(20, 220, 472, 4)
  g.fillRect(20, 309, 472, 4)
  g.fillStyle = '#fffdf4'
  g.font = '700 88px Georgia, "Times New Roman", serif'
  g.fillText('ESTRELLA', 256, 270, 446)
  g.font = '700 40px Georgia, serif'
  g.fillText('DE LEVANTE', 256, 344, 300)
  g.font = '600 24px Futura, Arial, sans-serif'
  g.fillText('MURCIA', 256, 392)
  return textureOf(canvas)
}
function paintCollar(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 220
  const g = canvas.getContext('2d')!
  g.fillStyle = '#0b5230'
  g.fillRect(0, 0, 512, 220)
  g.fillStyle = '#d8c98a'
  g.fillRect(0, 8, 512, 6)
  g.fillRect(0, 206, 512, 6)
  for (const x of [128, 384]) {
    star(g, x, 96, 46)
    g.strokeStyle = '#e2b93b'
    g.lineWidth = 8
    g.stroke()
    g.fillStyle = '#fffdf4'
    g.textAlign = 'center'
    g.font = '700 26px Georgia, serif'
    g.fillText('ESTRELLA', x, 176)
  }
  return textureOf(canvas)
}
function paintDash(canvas: HTMLCanvasElement, kmh: number): void {
  const g = canvas.getContext('2d')!
  g.fillStyle = '#05080c'
  g.fillRect(0, 0, 128, 160)
  g.fillStyle = '#eaf6ff'
  g.textAlign = 'center'
  g.font = '700 74px "Avenir Next", Arial, sans-serif'
  g.fillText(String(kmh), 64, 88)
  g.font = '600 18px "Avenir Next", Arial, sans-serif'
  g.fillStyle = '#8fb4c9'
  g.fillText('km/h', 64, 112)
  for (let i = 0; i < 5; i += 1) {
    g.fillStyle = i < 4 ? '#4be38a' : '#1b3a2a'
    g.fillRect(24 + i * 17, 130, 13, 12)
  }
  g.fillStyle = '#4be38a'
  g.fillRect(8, 8, Math.min(112, (kmh / 25) * 112), 6)
}

/** Knitted: the light breaks along the stitches. */
function knit(material: THREE.MeshStandardMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKnit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKnit = position;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKnit;').replace('#include <color_fragment>', `#include <color_fragment>
      vec2 stitch = vec2(vKnit.x + vKnit.z * 0.35, vKnit.z - vKnit.y) * 340.0;
      stitch.y += abs(fract(stitch.x) - 0.5) * 1.1;
      float yarn = smoothstep(0.05, 0.5, abs(fract(stitch.y) - 0.5)) * smoothstep(0.02, 0.3, abs(fract(stitch.x) - 0.5));
      diffuseColor.rgb *= 0.62 + 0.75 * yarn;`)
  }
}

/** Something for glass and metal to give back: a blue dusk with the street's lamps in it. */
export function paintSurroundings(renderer: THREE.WebGLRenderer): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const g = canvas.getContext('2d')!
  const fall = g.createLinearGradient(0, 0, 0, 128)
  fall.addColorStop(0, '#26385c')
  fall.addColorStop(0.48, '#5a5f7c')
  fall.addColorStop(0.52, '#4b3a2c')
  fall.addColorStop(1, '#1a1511')
  g.fillStyle = fall
  g.fillRect(0, 0, 256, 128)
  const random = seeded(5)
  for (let i = 0; i < 26; i += 1) {
    const x = random() * 256, y = 34 + random() * 28, r = 2 + random() * 5
    const glow = g.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, '#fff4dc')
    glow.addColorStop(0.4, '#ffc47a')
    glow.addColorStop(1, 'rgba(255,170,90,0)')
    g.fillStyle = glow
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.mapping = THREE.EquirectangularReflectionMapping
  const generator = new THREE.PMREMGenerator(renderer)
  const result = generator.fromEquirectangular(texture).texture
  generator.dispose()
  texture.dispose()
  return result
}
