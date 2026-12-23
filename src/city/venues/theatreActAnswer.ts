/**
 * GEO: a telephone as tall as the set comes up through the trap, and on it the
 * answer that ChatGPT gave on 22 December 2026 is written again. It is the
 * capture, set again word for word at twice its size so that it can be read,
 * uncovered a line at a time, and cut before the next agency.
 */
import * as THREE from 'three'
import { type Builder, ease, land } from './theatreActKit'
import { FLOOR } from './theatreShader'
import { rounded, section } from './theatreForm'

/** Metres: the width of the lit screen, the black round it, the metal, and how thick it all is. */
const SCREEN = 4, BLACK = 0.075, METAL = 0.06, THICK = 0.5, CORNER = 0.56
const WIDE = SCREEN + (BLACK + METAL) * 2, HIGH = WIDE * 2.08
/** Pixels: the capture, and the telephone's own bar over it. The picture has two for each of them; a telephone upright does not get to show them all. */
const SHOT = { w: 760, h: 1176 }, BAR = 104, FINE = { upright: 1.25, wide: 2 }
/** What is seen of it: down to the last line. */
const SEEN = METAL + BLACK + ((SHOT.h + BAR - 8) * SCREEN) / SHOT.w
/** The pieces of the answer on the capture, in the order they are written: from and to, across and down. */
const LINE: readonly (readonly [number, number, number, number])[] = [
  [230, 138, 745, 286],
  [22, 316, 745, 364], [22, 364, 745, 413], [22, 413, 745, 463], [22, 463, 745, 512], [22, 512, 745, 562],
  [22, 592, 745, 642], [22, 642, 745, 692],
  [22, 736, 745, 794],
  [22, 810, 238, 1026], [244, 818, 745, 870], [244, 870, 745, 922],
  [244, 922, 745, 973], [244, 973, 745, 1023], [244, 1023, 745, 1072], [244, 1072, 745, 1122], [244, 1122, 745, 1176],
]
/** The question goes in at once; the machine thinks for a moment and then goes on without stopping. */
const written = (t: number): number => (t < 1.15 ? ease((t - 0.35) / 0.3) : 1 + (t - 1.15) / 0.2)

export const answer: Builder = async (kit, _act, plan, breathe) => {
  const shot = await kit.image('/textures/theatre/answer.webp'), canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!
  const fine = plan.upright ? FINE.upright : FINE.wide
  canvas.width = SHOT.w * fine
  canvas.height = (SHOT.h + BAR) * fine
  pen.scale(fine, fine)
  pen.imageSmoothingQuality = 'high'
  pen.fillStyle = '#fdfdfd'
  pen.fillRect(0, 0, SHOT.w, SHOT.h + BAR)
  pen.drawImage(shot, 0, BAR, SHOT.w, SHOT.h)
  // The telephone's own: the hour, its signal and what is left of the battery.
  pen.fillStyle = '#0d0d0d'
  pen.font = `600 34px ${kit.type.display}`
  pen.textAlign = 'center'
  pen.fillText('9:41', 132, 66)
  for (let i = 0; i < 4; i += 1) { pen.beginPath(); pen.roundRect(566 + i * 11, 59 - i * 5.5, 7.5, 8 + i * 5.5, 2.2); pen.fill() }
  pen.lineWidth = 5
  pen.strokeStyle = '#0d0d0d'
  for (const r of [9, 18, 27]) { pen.beginPath(); pen.arc(636, 67, r, -Math.PI * 0.75, -Math.PI * 0.25); pen.stroke() }
  pen.lineWidth = 2.4
  pen.globalAlpha = 0.45
  pen.beginPath(); pen.roundRect(672, 41, 48, 24, 8); pen.stroke()
  pen.globalAlpha = 1
  pen.beginPath(); pen.roundRect(676, 45, 34, 16, 5); pen.fill()
  const map = kit.texture(canvas)
  await breathe()

  const uWritten = { value: 0 }, uLit = { value: 1 }
  const front = kit.phone({
    uShot: { value: map }, uShotSize: { value: new THREE.Vector2(SHOT.w, SHOT.h + BAR) }, uWritten, uLit,
    uGlass: { value: new THREE.Vector2(SCREEN / 2 + BLACK, HIGH - METAL * 2) }, uScreen: { value: new THREE.Vector4(SCREEN / 2, CORNER, BLACK, SCREEN / SHOT.w) },
    uLine: { value: Array.from({ length: 18 }, (_, i) => { const [x0, y0, x1, y1] = LINE[i] ?? [0, -9, 0, -9]; return new THREE.Vector4(x0, y0 + BAR, x1, y1 + BAR) }) },
  })
  const titanium = kit.solid({ colour: 0xc9c0b4, rough: 0.27, metal: 1 }, { colour: 0x050506, rough: 0.12 }, { brushed: true })
  const body = new THREE.Group(), glass = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(SCREEN + BLACK * 2, HIGH - METAL * 2).translate(0, HIGH / 2 - METAL, 0)), front)
  glass.position.set(0, METAL, THICK + 0.004)
  body.add(kit.carve(titanium, (form) => {
    form.solid([rounded(WIDE, HIGH, CORNER + BLACK + METAL, 14)], section(THICK, METAL, 0.09, 5), [0, HIGH / 2, 0], true)
    // The side button, and the two of the volume on the other side.
    for (const [side, y, h] of [[1, HIGH - 2.75, 1.0], [-1, HIGH - 2.35, 0.66], [-1, HIGH - 3.2, 0.66]] as const) form.box(side > 0 ? WIDE / 2 - 0.05 : -WIDE / 2 - 0.035, side > 0 ? WIDE / 2 + 0.035 : -WIDE / 2 + 0.05, y - h / 2, y + h / 2, THICK * 0.33, THICK * 0.67, 0.035)
  }), glass)
  await breathe()

  // The trap: a steel lip round the hole it comes out of.
  const lip = kit.carve(kit.solid({ colour: 0x8d8f94, rough: 0.35, metal: 1 }), (form) => form.solid([rounded(WIDE + 0.42, THICK + 0.42, 0.2, 6), rounded(WIDE + 0.26, THICK + 0.26, 0.14, 6).reverse()], section(0.03, 0.012, 0, 2)))
  lip.rotation.x = -Math.PI / 2
  lip.position.z = THICK / 2
  const turn = new THREE.Group(), group = new THREE.Group(), z = plan.upright ? -36.4 : -35.9
  turn.add(body, lip)
  group.add(turn)
  group.position.set(plan.x, FLOOR, z)
  group.scale.setScalar(plan.size)
  // On a telephone the figure stands before its foot: it comes up a little more, so that nothing written is behind it.
  const YAW = plan.upright ? -0.26 : -0.4, seen = SEEN + (plan.upright ? 0.62 : 0), low = -(seen + 0.25)
  const pane = { at: new THREE.Vector3(), to: new THREE.Vector3(0, 0, 1), half: new THREE.Vector2((SCREEN / 2) * plan.size, (seen / 2) * plan.size), colour: new THREE.Vector3() }
  let yaw = 0, place = 0
  return {
    group, pane,
    look: {
      top: [2.2, 2.3, 2.5], left: [1.6, 1.9, 2.6], right: [4.6, 4.3, 3.8], hall: [0.016, 0.009, 0.005],
      key: [0.7, 0.74, 0.82], aim: [plan.x, 4.2, z],
      // They open like a fan from behind it.
      behind: [
        { at: [plan.x - 1.9, 9.1, -40.2], to: [plan.x - 6.4, FLOOR, -38.2], colour: [0.46, 0.64, 1.15], open: 4.4, ray: 0.022, follows: 0.5 },
        { at: [plan.x - 0.8, 9.3, -40.4], to: [plan.x - 3.7, FLOOR, -38.0], colour: [0.70, 0.84, 1.15], open: 4.4, ray: 0.024, follows: 0.8 },
        { at: [plan.x + 0.6, 9.3, -40.4], to: [plan.x + 2.5, FLOOR, -38.0], colour: [0.80, 0.90, 1.12], open: 4.4, ray: 0.024, follows: 0.8 },
        { at: [plan.x + 1.7, 9.1, -40.2], to: [plan.x + 4.2, FLOOR, -38.2], colour: [1.15, 0.90, 0.62], open: 4.4, ray: 0.022, follows: 0.5 },
      ],
      wash: [0.055, 0.080, 0.140], washAt: [plan.x, 4.9, 4.4, 5.0], house: [0.62, 0.72, 0.95],
    },
    enter(value) { place = value; body.position.y = seen - HIGH + low * (1 - land(value)); lip.scale.setScalar(Math.max(0.001, ease(value * 5))) },
    step({ seconds, elapsed, since, hand }) {
      uWritten.value = written(since)
      const wanted = YAW + hand.on * hand.x * 0.16 + 0.014 * Math.sin(seconds * 0.6)
      yaw += (wanted - yaw) * Math.min(1, elapsed * (yaw === 0 ? 1e3 : 5))
      turn.rotation.y = yaw
      pane.to.set(Math.sin(yaw), 0, Math.cos(yaw))
      pane.at.set(plan.x, FLOOR + (seen / 2) * plan.size * place, z).addScaledVector(pane.to, THICK * plan.size)
      pane.colour.setScalar(1.25 * ease(place * 1.6 - 0.5))
    },
    dispose() {},
  }
}
