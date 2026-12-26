/**
 * Web design: a laptop as wide as the set rolls in on its wagon, opens, and
 * what it shows is this very site. Then the city comes out of the picture: the
 * cathedral and its streets stand up on the keyboard, under their own snow.
 */
import * as THREE from 'three'
import { OUTPUT } from '../glsl'
import { type Builder, ease, land } from './theatreActKit'
import { RIGGING, STUDIO } from './theatreActShader'
import { MARK } from './theatreActPlain'
import { rounded, section } from './theatreForm'
import { buildMaquette } from './theatreMaquette'
import { FLOOR } from './theatreShader'

/** Metres: the lid and what it leaves round the screen, how deep the deck is, both thicknesses, and the wagon under it. */
const WIDE = 5.9, HIGH = 3.86, RIM = 0.11, DEEP = 4.0, BASE = 0.2, LID = 0.12, WAGON = 1.0, TILT = 0.12
/** Its share of the size it was drawn at, and how far it opens, from shut. */
const SIZE = 0.95, OPEN = 1.9
/** Pixels of the screen. */
const SHOT = { w: 1600, h: 1000 }
/** The piece of the city that stands on it: the cathedral, seen from where the site opens. Metres of the city in one of the stage. */
const FAR = [298, -315] as const, SCALE = 36, PIECE = { wide: 5.5, deep: 3.2, back: 0.14, near: 18 }

const SCREEN_VERTEX = /* glsl */ `
varying vec3 vP;
varying vec3 vN;
varying vec2 vUv;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  vN = mat3(modelMatrix) * normal;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
const SCREEN_FRAGMENT = /* glsl */ `
${RIGGING}
${STUDIO}
uniform sampler2D uShot;
uniform float uLit;
varying vec3 vN;
varying vec2 vUv;
void main() {
  if (vP.y < FLOOR - 0.01) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  vec3 shown = texture2D(uShot, vUv).rgb * uLit * smoothstep(0.0, 0.4, dot(N, V));
  vec3 shine = studio(vP, reflect(-V, N), 0.03) * (0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0)) + vec3(0.002);
  if (uBelow < 0.5) {
    // The picture was already taken through the lens.
    gl_FragColor = vec4(shown + toneMapping(shine), 1.0);
    #include <colorspace_fragment>
  } else gl_FragColor = vec4(shown + shine, mix(1.0, clamp((-30.0 - vP.z) / 13.0, 0.0, 1.0), uBelow));
}
`
const SNOW_VERTEX = /* glsl */ `
attribute vec4 aMote;
uniform float uTime;
uniform float uHeight;
uniform float uFall;
varying float vSeen;
void main() {
  vec3 box = vec3(${(WIDE - 0.3).toFixed(2)}, 5.2, 3.1), p = aMote.xyz * box;
  p.y = mod(p.y - uTime * (0.35 + 0.3 * aMote.w), box.y);
  p.x += 0.12 * sin(uTime * 0.7 + aMote.w * 50.0);
  p.z += 0.10 * cos(uTime * 0.6 + aMote.w * 80.0);
  p -= vec3(box.x * 0.5, 0.0, ${(DEEP - 0.1).toFixed(2)});
  vSeen = uFall * smoothstep(box.y, box.y * 0.7, p.y) * smoothstep(0.0, 0.15, p.y) * (0.45 + 0.55 * aMote.w);
  vec4 at = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * at;
  gl_PointSize = uHeight * (0.030 + 0.045 * aMote.w * aMote.w) / -at.z;
}
`
const SNOW_FRAGMENT = /* glsl */ `
varying float vSeen;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  gl_FragColor = vec4(vec3(0.9, 0.95, 1.0) * vSeen * smoothstep(0.25, 0.0, dot(q, q)), 1.0);
${OUTPUT}
}
`

export const page: Builder = async (kit, _act, plan, breathe) => {
  // --- What it shows ------------------------------------------------------------------------------------------------
  const poster = await kit.image('/city/poster.webp'), canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, { display } = kit.type
  canvas.width = SHOT.w
  canvas.height = SHOT.h
  const crop = (poster.height * SHOT.w) / SHOT.h
  pen.drawImage(poster, poster.width * 0.506 - crop / 2, 0, crop, poster.height, 0, 0, SHOT.w, SHOT.h)
  const shade = pen.createLinearGradient(0, 0, 0, 170)
  shade.addColorStop(0, 'rgba(6,10,22,.6)')
  shade.addColorStop(1, 'rgba(6,10,22,0)')
  pen.fillStyle = shade
  pen.fillRect(0, 0, SHOT.w, 170)
  pen.fillStyle = '#fff'
  pen.font = `600 27px ${display}`
  for (const [text, x] of [['Servicios', 54], ['Casos', 208], ['Blog', 322]] as const) pen.fillText(text, x, 66)
  pen.beginPath(); pen.roundRect(SHOT.w - 206, 27, 152, 60, 10); pen.fill()
  pen.fillStyle = '#0b0e16'
  pen.textAlign = 'center'
  pen.fillText('Contacto', SHOT.w - 130, 66)
  pen.save()
  pen.translate(SHOT.w / 2 - 26, 30)
  pen.scale(52 / 397, 52 / 397)
  pen.fillStyle = '#fff'
  pen.fill(new Path2D(MARK))
  pen.restore()
  const shot = kit.texture(canvas)
  await breathe()

  // --- The laptop ----------------------------------------------------------------------------------------------------------
  const group = new THREE.Group(), wagon = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(), z = plan.upright ? -34.6 : -34.1
  group.position.set(plan.x + (plan.upright ? 0 : -0.06), FLOOR, z)
  group.scale.setScalar(plan.size * SIZE)
  group.add(wagon)
  wagon.add(body)
  const alloy = kit.solid({ colour: 0x9a9da3, rough: 0.3, metal: 1 }, { colour: 0x86898f, rough: 0.4, metal: 1 }, { brushed: true }), black = kit.solid({ colour: 0x08080a, rough: 0.34 })
  // Its wagon: a black block a little narrower than what it carries, whose top leans to the house.
  wagon.add(kit.carve(black, (form) => {
    form.box(-WIDE / 2 + 0.55, WIDE / 2 - 0.55, 0.09, WAGON - 0.03, -DEEP + 0.5, -0.45, 0.03)
    for (const x of [-WIDE / 2 + 0.8, WIDE / 2 - 1.0]) for (const at of [-DEEP + 0.8, -1.0]) form.box(x, x + 0.2, 0, 0.12, at, at + 0.2, 0.03)
  }))
  // Lying forms are drawn standing and laid down: their front is the top.
  const laid = (mesh: THREE.Mesh, y: number): THREE.Mesh => { mesh.rotation.x = -Math.PI / 2; mesh.position.set(0, y, -DEEP / 2); return mesh }
  const deck = laid(kit.carve(alloy, (form) => form.solid([rounded(WIDE, DEEP, 0.28, 8)], section(BASE, 0.03, 0.07, 3), [0, 0, 0], true)), 0)
  body.add(deck)
  body.add(kit.carve(kit.solid({ colour: 0x0b0b0d, rough: 0.5 }), (form) => {
    for (let row = 0; row < 6; row += 1) for (let i = 0; i < 14; i += 1) { const wide = (WIDE - 1.1) / 14, x = -(WIDE - 1.1) / 2 + i * wide, at = -DEEP + 0.42 + row * 0.345; form.box(x + 0.02, x + wide - 0.02, BASE - 0.01, BASE + 0.022, at, at + 0.305, 0.02) }
  }))
  const pad = laid(kit.carve(kit.solid({ colour: 0x7f8288, rough: 0.34, metal: 1 }), (form) => form.solid([rounded(2.0, 1.0, 0.07, 5)], section(0.012, 0.006, 0, 2), [0, -DEEP / 2 + 0.68, 0])), BASE)
  body.add(pad)
  body.position.y = WAGON
  body.rotation.x = TILT
  await breathe()
  lid.position.set(0, BASE + 0.02, -DEEP + 0.06)
  const uLit = { value: 0 }, glass = kit.own(SCREEN_VERTEX, SCREEN_FRAGMENT, { uShot: { value: shot }, uLit })
  // Shut, the lid lies face down on the deck; its front is the screen.
  const front = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(WIDE - RIM * 2, HIGH - RIM * 2)), glass)
  front.frustumCulled = false
  front.position.set(0, HIGH / 2, LID + 0.004)
  lid.add(kit.carve(kit.solid({ colour: 0x9a9da3, rough: 0.3, metal: 1 }, { colour: 0x030304, rough: 0.12 }, { brushed: true }), (form) => form.solid([rounded(WIDE, HIGH, 0.26, 8)], section(LID, 0.02, 0.05, 3), [0, HIGH / 2, 0], true)), front)
  body.add(lid)
  await breathe()

  // --- The city, and its snow ------------------------------------------------------------------------------------------------
  const long = Math.hypot(...FAR), far = [FAR[0] / long, FAR[1] / long] as const, depth = PIECE.deep * SCALE
  const city = buildMaquette(kit.city.scene, kit.city.materials, { at: [far[0] * -PIECE.near, far[1] * -PIECE.near], far: FAR, half: [(PIECE.wide * SCALE) / 2, depth / 2] })
  if (city) {
    // Beyond what the boards need to show, and twice the work.
    city.group.traverse((one) => { one.userData.alone = true })
    group.add(city.group)
  }
  // East is its right hand and its far side is by the screen.
  const lay = new THREE.Matrix4().makeTranslation(0, BASE + 0.03, -DEEP + PIECE.back + PIECE.deep / 2).scale(new THREE.Vector3(1 / SCALE, 1 / SCALE, 1 / SCALE))
    .multiply(new THREE.Matrix4().set(-far[1], 0, far[0], 0, 0, 1, 0, 0, -far[0], 0, -far[1], 0, 0, 0, 0, 1)).multiply(new THREE.Matrix4().makeTranslation(far[0] * PIECE.near, 0, far[1] * PIECE.near))
  await breathe()
  const flakes = kit.keep(new THREE.BufferGeometry()), many = 260, uFall = { value: 0 }
  flakes.setAttribute('aMote', new THREE.BufferAttribute(Float32Array.from({ length: many * 4 }, () => Math.random()), 4)).setAttribute('position', new THREE.BufferAttribute(new Float32Array(many * 3), 3))
  const snow = new THREE.Points(flakes, kit.own(SNOW_VERTEX, SNOW_FRAGMENT, { uFall }, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }))
  snow.frustumCulled = false
  snow.renderOrder = 4
  snow.position.y = BASE
  snow.userData.alone = true
  body.add(snow)

  const YAW = plan.upright ? -0.12 : -0.26
  const pane = { at: new THREE.Vector3(), to: new THREE.Vector3(0, 0, 1), half: new THREE.Vector2((WIDE / 2) * plan.size * SIZE, (HIGH / 2) * plan.size * SIZE), colour: new THREE.Vector3() }, middle = new THREE.Vector3()
  let yaw = YAW, place = 0
  return {
    group, pane,
    look: {
      top: [2.3, 2.4, 2.6], left: [1.6, 1.9, 2.6], right: [3.8, 3.6, 3.4], hall: [0.016, 0.009, 0.005],
      key: [0.6, 0.62, 0.7], aim: [plan.x, 3.4, z - 2],
      // Four from above, along the snow.
      behind: [
        { at: [plan.x - 3.0, 9.1, -40.9], to: [plan.x - 3.9, FLOOR, -41.0], colour: [0.50, 0.66, 1.15], open: 4.4, ray: 0.024, follows: 0.4 },
        { at: [plan.x - 1.0, 9.3, -41.0], to: [plan.x - 1.3, FLOOR, -41.4], colour: [0.72, 0.84, 1.15], open: 4.4, ray: 0.022, follows: 0.6 },
        { at: [plan.x + 1.0, 9.3, -41.0], to: [plan.x + 1.3, FLOOR, -41.4], colour: [0.72, 0.84, 1.15], open: 4.4, ray: 0.022, follows: 0.6 },
        { at: [plan.x + 3.0, 9.1, -40.9], to: [plan.x + 3.7, FLOOR, -41.0], colour: [1.15, 0.90, 0.62], open: 4.4, ray: 0.022, follows: 0.4 },
      ],
      wash: [0.045, 0.070, 0.135], washAt: [plan.x, 5.6, 4.8, 4.4], house: [0.62, 0.72, 0.95],
    },
    // From the wing on the right, shut; it opens as it stops.
    enter(value) { place = value; wagon.position.x = (plan.upright ? 7.6 : 6.6) * (1 - land(value)) },
    step({ seconds, elapsed, since, hand }) {
      const open = land((since + 0.35) / 1.15)
      lid.rotation.x = Math.PI / 2 - OPEN * open
      uLit.value = ease((since - 0.35) / 0.5)
      yaw += (YAW + hand.on * hand.x * 0.14 + 0.010 * Math.sin(seconds * 0.5) - yaw) * Math.min(1, elapsed * 5)
      wagon.rotation.y = yaw
      group.updateMatrixWorld(true)
      if (city) { city.model.multiplyMatrices(body.matrixWorld, lay); city.up.value = Math.max(0, Math.min(1, (since - 1.0) / 1.9)); city.group.visible = city.up.value > 0 }
      uFall.value = 0.9 * ease((since - 1.4) / 1.2)
      front.getWorldPosition(middle)
      pane.at.copy(middle)
      pane.to.set(0, 0, 1).transformDirection(front.matrixWorld)
      pane.colour.set(0.16, 0.21, 0.36).multiplyScalar(uLit.value * ease(place * 2 - 1))
    },
    dispose() { city?.dispose() },
  }
}
