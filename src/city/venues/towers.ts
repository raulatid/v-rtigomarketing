/**
 * The blog, in the Torres Fuertes. The towers go dark floor by floor, the blue climbs their pylons like a charge,
 * and their two bowed fronts come on window by window: an article on one, the next on the other a few floors
 * below. Going through them is riding a lift round the towers; pressing one opens its windows until all is light.
 */
import * as THREE from 'three'
import { fronts } from '../landmarks/towersPlan'
import { writeShaders } from '../shaders'
import { Board, picture, siteType } from './board'
import { aside } from './stroke'
import { createBody } from './towersBody'
import { glassMaterial, type Look, newLook, Strip } from './towersGlass'
import { coverSrc, paintPage, ROW } from './towersPage'
import { along, bandOf, clamp, eyeAt, type Frame, frameFor, mix, type Pose, pose, ramp, sideOf, siteOf } from './towersRide'
import { GATES, type OpenVenue, type Post } from './venue'

/** Seconds: from the gate to the first article, the leap into the glass, the way back from it, and out. */
const ARRIVE = 3.3, LEAP = 0.9, BACK = 0.8, LEAVE = 1.15
/** How hard the ride pulls towards its stop. */
const PULL = 5.4
const STRETCHES = 6

interface Stretch {
  /** Its article, or -1. */
  index: number
  board: Board
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  look: Look
  painted: boolean
  pictured: boolean
}
type Mode = 'arriving' | 'riding' | 'leaping' | 'covered' | 'returning' | 'leaving'

const nextFrame = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(resolve))

export const openTowers: OpenVenue<Post> = async (host) => {
  const { items, scene, camera, renderer, shared, still, small, onShow, onChoose } = host
  const count = items.length, last = count - 1, type = await siteType()
  const body = createBody(host), { light } = body
  await nextFrame()

  const [west, south] = fronts().map((front) => new Strip(front)) as [Strip, Strip]
  const strips = [west, south] as const, site = siteOf(strips)
  const canvas = renderer.domElement
  const measure = (): Frame => frameFor(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), count, west.wide)
  let frame = measure()

  // --- The stretches of lit glass, handed on from article to article -------------------------
  const group = new THREE.Group()
  const across = small ? 768 : 1152
  const stretches: Stretch[] = []
  const makeBoard = (): Board => new Board(across, Math.round((across * (frame.cover + frame.words) * ROW) / west.wide), renderer)
  for (let i = 0; i < Math.min(STRETCHES, count); i += 1) {
    const board = makeBoard(), look = newLook(board.texture), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(west.geometry, glassMaterial(shared, look))
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    stretches.push({ index: -1, board, mesh, look, painted: false, pictured: false })
  }
  // Paper over everything: the light an article opens into, or the dark of a cut.
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uVeil: { value: new THREE.Vector4(0.984, 0.984, 0.98, 0) } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec4 uVeil; void main() { gl_FragColor = uVeil; }',
  }))
  veil.frustumCulled = false
  veil.renderOrder = 1000
  const sheet = veil.material.uniforms.uVeil!.value as THREE.Vector4
  group.add(veil)

  // --- The ride --------------------------------------------------------------------------------
  let mode: Mode = 'arriving', clock = 0, hurry = false, seen = 0, waited = 0, left = false
  let s = 0, speed = 0, goal = 0, shown = 0, dragging = false, from = 0, lean = 0, swing = 0, tug = 0
  const stroke = { across: 0, down: 0, from: 0 }
  /** For whoever wants no motion: what to do once the picture is covered. */
  let cut: { then: () => void; t: number; paper: boolean } | null = null
  const now = pose(), want = pose(), start = pose(), jump = pose(), dive = pose(), keep = pose(), gate = pose()
  jump.fov = 0
  gate.p.set(...GATES.blog.at)
  gate.at.set(...GATES.blog.look)
  const hand = { tower: -1, across: 0, up: 0, near: 0, x: 0, y: 0, sx: 0, sy: 0 }, press = { tower: 0, across: 0, up: 0 }
  const pictures = new Map<number, HTMLImageElement | null>()

  const show = (index: number): void => { if (index !== shown) { shown = index; onShow(index) } }
  /** The side of the towers for a place in the ride. A long trip crosses over once at its end, not at every floor. */
  const side = (): number => sideOf(dragging ? s : goal + clamp(s - goal, -1, 1))
  const rest = (target: Pose, seconds: number): Pose =>
    eyeAt(target, site, frame, clamp(s, -0.4, last + 0.4), side(), lean + (still ? 0 : Math.sin(seconds * 0.23) * 0.012 - hand.sx * 0.03), still ? 0 : Math.sin(seconds * 0.31) * 0.25 + hand.sy * 0.8)
  /** Changes something the eye's place depends on without the eye noticing: what it would jump, it makes up for little by little. */
  const splice = (change: () => void): void => {
    change()
    rest(want, seen)
    jump.p.copy(now.p).sub(want.p)
    jump.at.copy(now.at).sub(want.at)
    jump.fov = now.fov - want.fov
  }

  const paint = (one: Stretch): void => {
    const post = items[one.index]!, cover = pictures.get(one.index) ?? null
    one.board.paint((pen, w, h) => paintPage(pen, w, h, post, cover, { wide: strips[one.index % 2]!.wide, cover: frame.cover, words: frame.words, text: clamp(19.5 * frame.pixel, 0.55, 1.7) }, type))
    one.painted = true
    one.pictured = cover !== null
  }
  const fetchPicture = (index: number): void => {
    if (pictures.has(index)) return
    pictures.set(index, null)
    void picture(coverSrc(items[index]!.cover)).then((image) => {
      if (left || !image) return
      pictures.set(index, image)
      const one = stretches.find((stretch) => stretch.index === index)
      if (one) one.painted = false
    })
  }
  /** The articles worth having on the glass, the one asked for first. */
  const wanted = (): number[] => {
    const at = Math.round(s), list = [goal, at, at + 1, at - 1, goal + 1, goal - 1, goal + 2, goal - 2, goal + 3]
    return [...new Set(list)].filter((i) => i >= 0 && i <= last).slice(0, stretches.length)
  }
  const deal = (): void => {
    const list = wanted(), free = stretches.filter((one) => !list.includes(one.index))
    for (const index of list) {
      if (stretches.some((one) => one.index === index)) continue
      const one = free.pop()
      if (!one) break
      Object.assign(one, { index, painted: false, pictured: false })
      const strip = strips[index % 2]!
      one.mesh.geometry = strip.geometry
      one.look.uWide.value.set(...strip.grid)
      // At full speed there is no time to come on: it goes by lit.
      one.look.uShow.value.set(Math.abs(speed) > 2.5 ? 1 : 0, 0, 0, 0)
      one.look.uBand.value.w = (index * 7.31) % 97
    }
    // One page a frame, and none for the articles a long trip only passes by.
    for (const index of list) {
      const one = stretches.find((stretch) => stretch.index === index)
      if (!one || one.painted || Math.abs(index - goal) > 2) continue
      fetchPicture(index)
      paint(one)
      break
    }
    if (pictures.size > 12) for (const index of pictures.keys()) if (Math.abs(index - goal) > 5) { pictures.delete(index); break }
  }

  /** The article on that floor of that tower. */
  const articleAt = (tower: number, up: number): number => {
    for (const { index } of stretches) {
      if (index < 0 || index % 2 !== tower) continue
      const [low, high] = bandOf(frame, s, index)
      if (up > low && up < high) return index
    }
    return -1
  }
  const sight = new THREE.Vector3()
  const pointAt = (right: number, up: number): { tower: number; across: number; up: number; index: number } | null => {
    sight.set(right, up, 0.5).unproject(camera).sub(camera.position)
    let best: { tower: number; across: number; up: number; far: number } | null = null
    strips.forEach((strip, tower) => {
      const hit = strip.hit(camera.position, sight)
      if (hit && (!best || hit.far < best.far)) best = { tower, ...hit }
    })
    if (!best) return null
    const { tower, across: at, up: height } = best as { tower: number; across: number; up: number }, index = articleAt(tower, height)
    return index < 0 ? null : { tower, across: at, up: height, index }
  }

  const choose = (tower: number, at: number, up: number): void => {
    Object.assign(press, { tower, across: at, up })
    clock = 0
    if (still) { cut = { then: () => { mode = 'covered'; waited = 0; onChoose(goal) }, t: 0, paper: true }; return }
    const { x, z, nx, nz } = strips[tower]!.at(at / strips[tower]!.wide)
    mode = 'leaping'
    start.p.copy(now.p); start.at.copy(now.at); start.fov = now.fov
    dive.at.set(x, up, z)
    dive.p.set(x + nx * 6, up - 0.5, z + nz * 6)
    dive.fov = 58
  }

  // --- Its lights ------------------------------------------------------------------------------
  /** The towers at second `t` of the arrival. */
  const lights = (t: number): void => {
    // Home time, from the ground up; then the blue fails, and for a moment there are no towers.
    light.uDark.value = t < 2.3 ? mix(-6, 82, clamp(t / 0.62)) : mix(82, -10, ramp(2.3, 3.2, t))
    const flicker = t > 0.42 && t < 0.72 && Math.sin(t * 90) > 0.2 ? 0.35 : 1
    light.uFlood.value = t < 2.05 ? mix(1, 0.012, ramp(0.42, 0.74, t)) * flicker : 1
    light.uNeon.value = t < 1.9 ? 1 - ramp(0.5, 0.72, t) : clamp((t - 1.98) / 0.6)
    light.uMirror.value = t < 2.1 ? mix(1, 0.2, ramp(0.3, 0.78, t)) : mix(0.2, 0.7, ramp(2.1, 3.2, t))
    light.uGloom.value = t < 1.1 ? mix(1, 0.1, ramp(0.36, 0.76, t)) : mix(0.1, 1, ramp(1.5, 2.3, t))
    // The charge: it beats once at their feet, and goes up just ahead of the eye.
    const rise = clamp((t - 1.12) / 0.92), up = 14 + 87 * rise ** 1.12
    light.uCharge.value.set(up, t < 0.84 ? 0 : t < 1.12 ? 0.9 * Math.sin(((t - 0.84) / 0.28) * Math.PI) : t < 2.0 ? 0.9 + 0.6 * rise : 3.2 * Math.exp(-(t - 2.0) * 4.5))
    light.uFilled.value = t < 1.12 ? -10 : t < 2.05 ? up : 120
  }
  /** The towers while riding: a car of light goes up and down their pylons with whoever reads. */
  const ridden = (elapsed: number): void => {
    const [, high] = bandOf(frame, s, s), ease = 1 - Math.exp(-elapsed * 8)
    light.uCharge.value.x = mix(light.uCharge.value.x, high, ease)
    light.uCharge.value.y = mix(light.uCharge.value.y, 0.04 + Math.min(1.3, Math.abs(speed) * 0.3), ease)
  }
  const settle = (): void => {
    Object.assign(light.uDark, { value: -10 })
    light.uFlood.value = light.uNeon.value = light.uGloom.value = 1
    light.uMirror.value = 0.7
    light.uFilled.value = -10
    light.uCharge.value.set(70, 0.04)
  }

  // --- Before the camera gets here ----------------------------------------------------------------
  deal()
  await nextFrame()
  for (const one of stretches.slice(0, 3)) { deal(); renderer.initTexture(one.board.texture); await nextFrame() }
  body.group.add(group)
  await writeShaders({ renderer, camera, rest: nextFrame, together: host.together }, body.group, scene)
  await host.warm(body.group)
  body.stand()
  onShow(0)

  const keys = [
    { t: 0, pose: gate }, { t: 0.62, pose: pose() }, { t: 1.12, pose: pose() }, { t: 2.0, pose: pose() }, { t: 2.45, pose: pose() }, { t: ARRIVE, pose: keep },
  ]
  const place = (k: number, out: number, up: number, aside: number, atUp: number, atAside: number, fov: number): void => {
    const { pose: key } = keys[k]!
    site.spot(key.p, out, up, aside)
    site.spot(key.at, 0, atUp, atAside)
    key.fov = fov
  }
  const direct = (): void => {
    const open = frame.tall ? 1.18 : 1
    gate.fov = frame.tall ? 62 : 46
    place(1, 62, 32, -5, 40, 0, 50 * open)
    place(2, 40, 15, -3, 36, 0, 62 * open)
    place(3, 27, 79, 3, 88, 1, 58 * open)
    place(4, 46, 82, 14, 72, 8, 50 * open)
  }
  direct()

  const seek = (index: number): void => {
    const next = clamp(index, 0, last)
    if (still && next !== goal) {
      cut = { then: () => { goal = s = next; speed = 0 }, t: 0, paper: false }
    } else splice(() => { goal = next })
    show(next)
  }

  let size = `${canvas.clientWidth}x${canvas.clientHeight}`
  const refit = (): void => {
    const was = size
    size = `${canvas.clientWidth}x${canvas.clientHeight}`
    if (was === size) return
    const { cover, words, pixel } = frame
    frame = measure()
    direct()
    if (cover !== frame.cover || words !== frame.words) {
      for (const one of stretches) { one.board.texture.dispose(); one.board = makeBoard(); one.look.uPage.value = one.board.texture; one.painted = false }
    } else if (Math.abs(pixel / frame.pixel - 1) > 0.06) for (const one of stretches) one.painted = false
  }

  const step = (elapsed: number, seconds: number): void => {
    refit()
    // The page put something over the city and has just taken it away.
    const away = seen > 0 && seconds - seen > 0.4
    seen = seconds
    const ease = (rate: number): number => 1 - Math.exp(-elapsed * rate)

    if (dragging) { speed = mix(speed, (s - from) / elapsed, ease(18)); from = s }
    else {
      speed += (PULL * PULL * (goal - s) - 2 * PULL * speed) * elapsed
      s += speed * elapsed
      swing += (-lean * 60 - swing * 13) * elapsed
      lean += swing * elapsed
    }
    hand.sx += (hand.x - hand.sx) * ease(3)
    hand.sy += (hand.y - hand.sy) * ease(3)
    hand.near += ((hand.tower >= 0 && mode === 'riding' ? 1 : 0) - hand.near) * ease(9)
    deal()

    rest(keep, seconds)
    if (cut) {
      cut.t += elapsed / (cut.paper ? 0.24 : 0.16)
      if (cut.paper) sheet.set(0.984, 0.984, 0.98, Math.min(1, cut.t))
      else sheet.set(0.02, 0.025, 0.05, Math.min(1, cut.t))
      if (cut.t >= 1.15) { const { then } = cut; cut = null; then() }
    } else if (mode !== 'covered' && mode !== 'leaping') sheet.w = Math.max(0, sheet.w - elapsed / (still ? 0.3 : 0.5))

    let on = 1, burst = 0
    if (mode === 'arriving') {
      if (still) {
        settle()
        if (clock === 0) { sheet.set(0.02, 0.025, 0.05, 1); clock = 1 }
        mode = 'riding'
      } else {
        clock += elapsed * (hurry ? 3 : 1)
        along(now, keys, Math.min(clock, ARRIVE))
        lights(clock)
        on = clamp((clock - 2.2) / 1.05)
        if (clock >= ARRIVE) { settle(); mode = 'riding' }
      }
    } else if (mode === 'leaping') {
      clock += elapsed
      const t = clamp(clock / LEAP), go = t * t, turn = ramp(0, 0.6, t)
      now.p.lerpVectors(start.p, dive.p, go)
      now.at.lerpVectors(start.at, dive.at, turn)
      now.fov = mix(start.fov, dive.fov, go)
      burst = 34 * t ** 2.6
      sheet.set(0.984, 0.984, 0.98, ramp(0.74, 0.97, t))
      // Called once the light has been drawn.
      if (clock > LEAP + 0.04) { mode = 'covered'; waited = 0; onChoose(goal) }
    } else if (mode === 'covered') {
      waited += elapsed
      sheet.w = 1
      if (away || waited > 1.8) { mode = 'returning'; clock = 0; jump.p.set(0, 0, 0); jump.at.set(0, 0, 0); jump.fov = 0 }
    }
    if (mode === 'returning') {
      clock += elapsed
      burst = 34 * (1 - ramp(0, 1, clock / BACK))
      if (clock >= BACK) mode = 'riding'
    }
    if (mode === 'riding' || mode === 'returning' || mode === 'covered') {
      const fade = Math.exp(-elapsed * 5.5)
      jump.p.multiplyScalar(fade)
      jump.at.multiplyScalar(fade)
      jump.fov *= fade
      if (still) { jump.p.set(0, 0, 0); jump.at.set(0, 0, 0); jump.fov = 0 }
      now.p.copy(keep.p).add(jump.p)
      now.at.copy(keep.at).add(jump.at)
      now.fov = keep.fov + jump.fov
      ridden(elapsed)
    } else if (mode === 'leaving') {
      clock += elapsed
      const t = clamp(clock / LEAVE), go = t * t * (3 - 2 * t), back = ease(7)
      now.p.lerpVectors(start.p, gate.p, go)
      now.at.lerpVectors(start.at, gate.at, go)
      now.fov = mix(start.fov, gate.fov, go)
      on = 1 - clamp(t / 0.8)
      const end = t >= 1
      light.uDark.value = end ? -10 : mix(light.uDark.value, -10, back)
      light.uFlood.value = end ? 1 : mix(light.uFlood.value, 1, back)
      light.uGloom.value = end ? 1 : mix(light.uGloom.value, 1, back)
      light.uNeon.value = end ? 1 : Math.min(1, light.uNeon.value + elapsed * 2)
      light.uMirror.value = end ? 1 : mix(light.uMirror.value, 1, back)
      light.uCharge.value.y = end ? 0 : mix(light.uCharge.value.y, 0, back)
      left = end
    }

    for (const one of stretches) {
      const { index, look: { uBand, uShow, uHand, uBurst } } = one
      one.mesh.visible = index >= 0
      if (index < 0) continue
      const [low, high] = bandOf(frame, s, index), { value: band } = uBand, { value: has } = uShow, near = 1 - ramp(0.2, 0.95, Math.abs(s - index))
      band.set(low, high, high - frame.cover * ROW, band.w)
      // The first comes on before its neighbours do; one that turns up on the way, as soon as it is there.
      has.x = mode === 'arriving' ? clamp(on * 1.25 - (index === goal ? 0 : 0.25)) : mode === 'leaving' ? Math.min(has.x, on) : still ? 1 : Math.min(1, has.x + elapsed / 0.8)
      has.y += (near - has.y) * ease(still ? 60 : 9)
      has.z = one.pictured ? clamp(has.z + (has.y > 0.4 && has.x > 0.85 ? elapsed : -elapsed) / 0.65) : 0
      // A page being painted again, with its picture just arrived, goes on showing what it had.
      if (one.painted) has.w = 1
      const mine = index % 2
      uHand.value.set(hand.across, hand.up, hand.tower === mine ? hand.near : 0, mode === 'arriving' ? 1 : 0.35)
      uBurst.value.set(press.across, press.up, burst, burst > 0 && press.tower === mine ? 1 : 0)
    }

    camera.position.copy(now.p)
    camera.lookAt(now.at)
    if (Math.abs(camera.fov - now.fov) > 0.001) { camera.fov = now.fov; camera.updateProjectionMatrix() }
  }

  return {
    indoors: null,
    step,
    go(index) {
      if (!count || mode === 'leaving' || mode === 'covered') return
      const next = ((index % count) + count) % count
      if (mode === 'arriving') hurry = true
      if (mode === 'leaping') { mode = 'riding'; sheet.w = 0 }
      seek(next)
    },
    turn(right, down) {
      if (mode === 'arriving') hurry = true
      if (mode !== 'riding' || !count) return
      if (!stroke.from) Object.assign(stroke, { across: 0, down: 0, from: performance.now() })
      stroke.across += right
      stroke.down += down
      if (still) { tug -= down; return }
      if (!dragging) splice(() => { dragging = true; from = s })
      hand.tower = -1
      // Past either end it gives, but less and less.
      const past = s < 0 ? -s : s > last ? s - last : 0
      s = clamp(s - (down * 1.75) / (1 + past * 9), -0.45, last + 0.45)
      lean = clamp(lean + (right * 1.3) / (1 + Math.abs(lean) * 6), -0.6, 0.6)
      swing = 0
      goal = clamp(Math.round(s), 0, last)
      show(goal)
    },
    release() {
      // Across, the way the arrows point: one article, and round from the last to the first like them.
      const way = stroke.from ? aside(stroke.across, stroke.down, performance.now() - stroke.from) : 0
      stroke.from = 0
      if (way) {
        tug = 0
        if (dragging) splice(() => { dragging = false })
        seek((Math.round(s) + way + count) % count)
        return
      }
      if (Math.abs(tug) > 0.06) seek(goal + Math.sign(tug))
      tug = 0
      if (!dragging) return
      // A flick is worth one article even when it is short.
      const flick = Math.abs(speed) > 0.5 ? Math.sign(speed) : 0, held = Math.round(s), aim = Math.round(s + speed * 0.3)
      splice(() => { dragging = false; goal = clamp(aim === held && flick && (held - s) * flick <= 0 ? held + flick : aim, 0, last) })
      show(goal)
    },
    press(right, up) {
      if (mode === 'arriving') { hurry = true; return }
      if (mode !== 'riding' || cut) return
      const hit = pointAt(right, up)
      if (!hit) return
      if (hit.index === goal) choose(hit.tower, hit.across, hit.up)
      else seek(hit.index)
    },
    over(right, up) {
      hand.x = right
      hand.y = up
      const hit = mode === 'riding' ? pointAt(right, up) : null
      hand.tower = hit ? hit.tower : -1
      if (hit) { hand.across = hit.across; hand.up = hit.up }
      return hit !== null
    },
    leave() {
      if (mode === 'leaving') return
      cut = null
      if (still) { cut = { then: () => { left = true }, t: 0, paper: false }; return }
      mode = 'leaving'
      clock = 0
      start.p.copy(now.p); start.at.copy(now.at); start.fov = now.fov
    },
    get left() { return left },
    dispose() {
      left = true
      body.dispose()
      for (const { board, mesh } of stretches) { board.texture.dispose(); mesh.material.dispose() }
      for (const { geometry } of strips) geometry.dispose()
      veil.geometry.dispose()
      veil.material.dispose()
    },
  }
}
