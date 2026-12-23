/**
 * SEO: the results of a search as a wall of glass that comes down from the
 * flies. The visitor's own is the last of five. It comes forward, goes up past
 * the others, which drop a place each with all their weight, and lights the
 * stage from the top.
 */
import * as THREE from 'three'
import { glass } from './theatreActGlass'
import { type Builder, ease, land } from './theatreActKit'
import { rounded, section } from './theatreForm'
import { word } from './theatreLetters'
import { FLOOR } from './theatreShader'

/** Metres: a slab, how far each is from the next, the foot of the last one, and the bar where it is asked. */
const WIDE = 4.9, HIGH = 0.92, THICK = 0.2, PITCH = 1.05, FOOT = 0.32, COUNT = 5
const BAR = { high: 0.76, y: FOOT + PITCH * COUNT + 0.1 }
/** Pixels of the print, a strip for each: the bar, the visitor's own and the other four. */
const STRIP = { w: 1280, h: 240 }, STRIPS = 6
/** Seconds: when it comes forward, when it begins to go up, how long that takes, and how long a slab takes to drop. */
const OUT = 0.9, UP = 1.15, CLIMB = 2.2, DROP = 0.3
const END = UP + CLIMB
const slot = (place: number): number => FOOT + PITCH * (COUNT - 1 - place) + HIGH / 2

/** Down a whole place, faster and faster, and a rebound that hardly shows: it weighs. */
const drop = (t: number): number => (t <= 0 ? 0 : t < DROP ? (t / DROP) ** 2 : 1 - 0.05 * Math.exp(-(t - DROP) * 9) * Math.abs(Math.sin((t - DROP) * 15)))
/** How far up it is, in places. It starts heavy, and arrives soft. */
const climbed = (t: number): number => { const u = Math.max(0, Math.min(1, (t - UP) / CLIMB)), a = u ** 2.2, b = (1 - u) ** 2.6; return (COUNT - 1) * (a / (a + b)) }
/** When it goes by each of the others, found once: they start to drop when it is half a place below them. */
const PASSES = Array.from({ length: COUNT - 1 }, (_, place) => { let t = UP; while (climbed(t) < COUNT - 1 - place - 0.62 && t < END) t += 0.01; return t })

export const results: Builder = async (kit, _act, plan, breathe) => {
  // --- The print ---------------------------------------------------------------------------------------------
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, { display } = kit.type
  canvas.width = STRIP.w
  canvas.height = STRIP.h * STRIPS
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.textBaseline = 'alphabetic'
  const bar = (x: number, y: number, w: number, h: number, colour: string): void => { pen.fillStyle = colour; pen.beginPath(); pen.roundRect(x, y, w, h, h / 2); pen.fill() }
  // Where it is asked.
  pen.strokeStyle = '#fff'
  pen.lineWidth = 13
  pen.lineCap = 'round'
  pen.beginPath(); pen.arc(122, 112, 34, 0, Math.PI * 2); pen.moveTo(148, 138); pen.lineTo(178, 168); pen.stroke()
  pen.fillStyle = '#fff'
  pen.font = `500 104px ${display}`
  pen.fillText('lo que vendes', 240, 154)
  // The visitor's own: the only one with a name.
  pen.fillStyle = '#fff'
  pen.fillRect(0, STRIP.h, STRIP.w, STRIP.h)
  pen.fillStyle = '#1c67ff'
  pen.beginPath(); pen.arc(118, STRIP.h + 120, 58, 0, Math.PI * 2); pen.fill()
  pen.fillStyle = '#fff'
  pen.font = `600 70px ${display}`
  pen.textAlign = 'center'
  pen.fillText('T', 118, STRIP.h + 145)
  pen.textAlign = 'left'
  pen.fillStyle = '#1246c9'
  pen.font = `600 112px ${display}`
  pen.letterSpacing = '-3px'
  pen.fillText('Tu empresa', 214, STRIP.h + 128)
  pen.letterSpacing = '0px'
  bar(220, STRIP.h + 162, 880, 20, '#c9ced8')
  bar(220, STRIP.h + 194, 610, 20, '#dde1e8')
  for (let i = 0; i < 4; i += 1) {
    const y = STRIP.h * (i + 2), long = [560, 430, 640, 490][i]!
    pen.fillStyle = '#6d7480'
    pen.beginPath(); pen.arc(118, y + 120, 50, 0, Math.PI * 2); pen.fill()
    bar(220, y + 62, long, 46, '#8a92a0')
    bar(220, y + 134, [900, 820, 760, 880][i]!, 20, '#4a505a')
    bar(220, y + 168, [540, 660, 480, 610][i]!, 20, '#4a505a')
  }
  const print = kit.texture(canvas), strip = (i: number, h: number): readonly [number, number, number, number] => [WIDE / 2, h / 2, 1 - (i + 1) / STRIPS, 1 / STRIPS]
  await breathe()

  // --- The wall ------------------------------------------------------------------------------------------------
  const group = new THREE.Group(), wall = new THREE.Group(), z = plan.upright ? -36.2 : -35.9
  group.position.set(plan.x + (plan.upright ? 0.18 : 0.12), FLOOR, z)
  group.scale.setScalar(plan.size)
  group.add(wall)
  const slab = (i: number): THREE.Mesh<THREE.BufferGeometry, ReturnType<typeof glass>> => kit.carve(glass(kit, print, strip(i, HIGH), 0.42), (form) => form.solid([rounded(WIDE, HIGH, 0.13, 7)], section(THICK, 0.022, 0.022, 3), [0, 0, -THICK / 2], true)) as THREE.Mesh<THREE.BufferGeometry, ReturnType<typeof glass>>
  const own = slab(1), others = [2, 3, 4, 5].map(slab)
  const asked = kit.carve(glass(kit, print, strip(0, BAR.high), 0.95), (form) => form.solid([rounded(WIDE, BAR.high, BAR.high / 2 - 0.001, 12)], section(THICK, 0.03, 0.03, 3), [0, 0, -THICK / 2], true)) as typeof own
  asked.position.y = BAR.y + BAR.high / 2
  wall.add(own, asked, ...others)
  await breathe()
  // Two steel guides, the beam they hang from and the cables that hold it, and a shoe behind each slab.
  const steel = kit.solid({ colour: 0x9ea2a9, rough: 0.3, metal: 1 }), top = BAR.y + BAR.high + 0.22
  wall.add(kit.carve(steel, (form) => {
    for (const x of [-1.75, 1.75]) {
      form.box(x - 0.07, x + 0.07, 0.03, top, -0.4, -0.24, 0.015)
      form.box(x - 0.2, x + 0.2, 0, 0.04, -0.52, -0.12, 0.012)
      form.add(new THREE.CylinderGeometry(0.014, 0.014, 12, 6), new THREE.Matrix4().makeTranslation(x, top + 6, -0.32))
    }
    form.box(-2.2, 2.2, top, top + 0.14, -0.42, -0.22, 0.02)
  }))
  await breathe()
  // The places, in metal, one to each height.
  const uNumber = Array.from({ length: COUNT }, () => kit.solid({ colour: 0x8f949c, rough: 0.24, metal: 1 }, { colour: 0xb9bec6, rough: 0.3, metal: 0.4, glow: 0.0 })), size = 0.62
  for (let place = 0; place < COUNT; place += 1) {
    const made = word(kit.type, String(place + 1))
    made.steps.forEach((step) => step())
    const { shapes, width } = made.glyphs[0]!
    const digit = kit.carve(uNumber[place]!, (form) => { for (const shape of shapes) form.solid(shape.map((ring) => ring.map(([a, b]): [number, number] => [(a - width / 2) * size, (b - 0.35) * size])), section(0.12, 0.014, 0.01, 2), [0, 0, -0.06]) })
    digit.position.set(-WIDE / 2 - 0.42, slot(place), 0)
    wall.add(digit)
  }
  await breathe()

  const YAW = plan.upright ? -0.16 : -0.3, first = uNumber[0]!.uniforms.uFaceColour!.value as THREE.Vector3, dull = first.clone(), firstSkin = uNumber[0]!.uniforms.uFaceSkin!.value as THREE.Vector3
  const pane = { at: new THREE.Vector3(), to: new THREE.Vector3(0, 0, 1), half: new THREE.Vector2((WIDE / 2) * plan.size, (HIGH / 2) * plan.size), colour: new THREE.Vector3() }
  const COLD = [0.5, 0.56, 0.68] as const, WARM = [0.95, 0.98, 1.05] as const
  const look = {
    top: [2.4, 2.5, 2.7] as const, left: [1.8, 2.1, 2.7] as const, right: [3.6, 3.6, 3.8] as const, hall: [0.016, 0.009, 0.005] as const,
    key: COLD as readonly [number, number, number], aim: [plan.x, 4.4, z] as const,
    // Two cross behind it and two go out to its sides.
    behind: [
      { at: [plan.x - 3.4, 9.1, -40.3], to: [plan.x - 4.9, FLOOR, -37.6], colour: [0.46, 0.64, 1.15], open: 4.2, ray: 0.022, follows: 0.5 },
      { at: [plan.x - 1.1, 9.3, -40.6], to: [plan.x + 3.6, FLOOR, -38.6], colour: [0.62, 0.78, 1.15], open: 4.0, ray: 0.02, follows: 0.7 },
      { at: [plan.x + 1.1, 9.3, -40.6], to: [plan.x - 3.6, FLOOR, -38.6], colour: [0.62, 0.78, 1.15], open: 4.0, ray: 0.02, follows: 0.7 },
      { at: [plan.x + 3.2, 9.1, -40.3], to: [plan.x + 3.9, FLOOR, -37.6], colour: [0.46, 0.64, 1.15], open: 4.2, ray: 0.022, follows: 0.5 },
    ] as const,
    wash: [0.05, 0.085, 0.17] as const, washAt: [plan.x, 4.6, 4.8, 4.6] as const, house: [0.6, 0.72, 1.0] as const,
  }
  let yaw = YAW, place = 0
  return {
    group, pane, look,
    enter(value) { place = value; wall.position.y = 9.4 * (1 - land(value)) },
    step({ seconds, elapsed, since, hand }) {
      yaw += (YAW + hand.on * hand.x * 0.16 + 0.012 * Math.sin(seconds * 0.55) - yaw) * Math.min(1, elapsed * 5)
      wall.rotation.y = yaw
      const up = climbed(since), forward = ease((since - OUT) / 0.4) * (1 - 0.45 * land((since - END) / 0.35)), there = ease((since - END + 0.12) / 0.3)
      own.position.set(0, slot(COUNT - 1 - up), 0.62 * forward)
      own.rotation.x = -0.05 * Math.sin(Math.PI * Math.max(0, Math.min(1, (since - UP) / CLIMB)))
      // Lit a little from the start: it can be followed. All of it, when it gets there.
      own.material.uniforms.uGlow.value = 0.42 + 0.2 * forward + 0.42 * there + 0.25 * Math.exp(-(Math.max(0, since - END)) * 3) * there
      others.forEach((one, i) => {
        const t = since - PASSES[i]!, down = drop(t)
        one.position.set(0, slot(i + down), 0)
        // Each swings a little on its shoes when it is let go.
        one.rotation.x = t > 0 ? 0.045 * Math.exp(-t * 4.5) * Math.sin(t * 17) : 0
      })
      asked.material.uniforms.uShown.value = 0.17 + 0.6 * ease((since - 0.05) / 0.8)
      first.copy(dull).lerp(new THREE.Vector3(1, 0.98, 0.94), there)
      firstSkin.z = 1.1 * there
      look.key = there > 0.5 ? WARM : COLD
      const glow = own.material.uniforms.uGlow.value
      pane.to.set(Math.sin(yaw), 0, Math.cos(yaw))
      pane.at.set(group.position.x, FLOOR + (own.position.y + wall.position.y) * plan.size, z).addScaledVector(pane.to, (own.position.z + THICK / 2) * plan.size)
      pane.colour.set(1.1, 1.16, 1.25).multiplyScalar(glow * ease(place * 2 - 1))
    },
    dispose() {},
  }
}
