/**
 * The pictures the home loads behind (`src/home/loading`), taken from the city itself: its first frame with every
 * light on, the same frame with the town's lights cut, and for each point of it when its light comes on and how far
 * away it is. Runs in a page of the dev server that has just built a city and drawn nothing yet; `plates.py` turns
 * what it posts into the files of `public/city`. To be run again whenever the city's first frame changes.
 */
import * as THREE from 'three'
import { dusky } from '/src/city/nightSky.ts'

/** Pixels of the finished plate. The wide one reaches past 21:9, so that `cover` always fits it by its height, as the camera does. */
export const PLATES = { wide: [2304, 960], tall: [1180, 1576] }
const SHARPER = 1.5, MAP_SHARE = 1 / 3, FAR = 6000, NEAR = 60

/** What gives off light, in the words of `glsl.ts`, and what is left of it in a town without power. */
const CUTS = [
  // The Christ of Monteagudo keeps half of his: alone on the horizon, he is the first thing anybody sees.
  ['vLit = aLit.rgb * aLit.rgb * 6.0;', 'vLit = aLit.rgb * aLit.rgb * 3.0;'],
  ['vec3 color = albedo * light * dark + glow;', 'vec3 color = albedo * light * dark;'],
  ['vec3 light = wash + (', 'vec3 light = ('],
  ['air(albedo * light + glow, vP)', 'air(albedo * light, vP)'],
  ['color += vColor.rgb * burn * 2.2;', ''],
  [`+ ${dusky(0.05, 0.032, 0.018)} * m.a`, ''],
  ['color += vPart.w * vec3(1.5, 0.82, 0.3)', 'color += 0.0 * vec3(1.5, 0.82, 0.3)'],
  ['albedo * light + burn + shine', 'albedo * light + shine'],
  ['color += glow;', ''],
  ['color += back * (seen + points);', 'color += back * seen;'],
  ['vec4(light * exp(-far * uFogDensity) * 1.6, shadow)', 'vec4(vec3(0.0), shadow)'],
  ['vLamp += vec3(0.115, 0.082, 0.055)', 'vLamp += 0.0 * vec3(0.115, 0.082, 0.055)'],
  ['vLamp += vec3(0.24, 0.15, 0.07)', 'vLamp += 0.0 * vec3(0.24, 0.15, 0.07)'],
  // The clouds are only orange because of the town under them.
  [`${dusky(0.075, 0.078, 0.105)} + ${dusky(0.075, 0.042, 0.022)} * exp(-up * 3.2)`, dusky(0.052, 0.062, 0.098)],
  ['color += vec3(1.0, 0.62, 0.3) * lamp *', 'color += 0.0 * lamp *'],
  ['color += vec3(0.050, 0.030, 0.016) * town * exp(-away * 0.00016);', ''],
  ['gl_FragColor = vec4(vLamp.rgb, vLamp.a *', 'gl_FragColor = vec4(vLamp.rgb, 0.0 *'],
  ['gl_FragColor = vec4(vColor * (core + halo * 0.2) + vec3(core * 0.3 * max(vColor.r, vColor.g)), 1.0);', 'gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);'],
]
const SIGN = 'vColor = mix(aColour, uFogFar,'

const post = async (name, blob) => { await fetch(`http://127.0.0.1:5198/${name}`, { method: 'POST', body: blob }) }
const drift = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j))
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }

export async function takePlates(city, shape) {
  const { renderer, scene, camera, shared, data } = city, canvas = renderer.domElement
  const [width, height] = PLATES[shape]
  canvas.style.cssText = `width:${width / 2}px;height:${height / 2}px`
  city.resize()
  renderer.setPixelRatio(2 * SHARPER)
  renderer.setSize(width / 2, height / 2, false)
  shared.uHeight.value = canvas.height

  // What moves is not in the picture: the page draws its own snow, and the searchlights come on with the city.
  scene.traverse((object) => {
    const uniforms = object.material?.uniforms
    if (uniforms?.uBox || uniforms?.uShow) object.visible = false
  })
  const hidden = (object) => object.material?.uniforms?.uShow
  const draw = () => { scene.traverse((o) => { if (hidden(o)) o.visible = false }); city.draw() }
  const keep = async (name) => { draw(); const blob = await new Promise((done) => canvas.toBlob(done, 'image/png')); await post(`${name}-${shape}.png`, blob); return createImageBitmap(blob) }

  city.step(5, 0.001)
  draw()
  const lit = await keep('lit')

  // --- The power goes ------------------------------------------------------------------------
  const seen = new Set(), hits = CUTS.map(() => 0)
  scene.traverse(({ material }) => {
    for (const one of Array.isArray(material) ? material : material ? [material] : []) {
      if (seen.has(one) || !one.fragmentShader) continue
      seen.add(one)
      CUTS.forEach(([from, to], k) => {
        for (const half of ['vertexShader', 'fragmentShader']) if (one[half].includes(from)) {
          one[half] = one[half].replaceAll(from, to)
          hits[k] += 1
        }
      })
      if (one.vertexShader.includes(SIGN)) one.vertexShader = one.vertexShader.replace(/vColor = mix\(aColour, uFogFar,[^;]+;/, 'vColor = uFogFar * 0.8;')
      one.needsUpdate = true
    }
  })
  // What only adds light to what is behind it goes whole: garlands, the lamps of the river, the wheel. Not the stars.
  const outside = (object) => { for (let o = object; o; o = o.parent) if (o.name === 'heavens') return true; return false }
  const glows = ({ blending, blendDst, transparent }) => blending === THREE.AdditiveBlending || (blending === THREE.CustomBlending && (blendDst === THREE.OneFactor || (transparent && blendDst === THREE.OneMinusSrcAlphaFactor)))
  scene.traverse((object) => { if (object.material && !Array.isArray(object.material) && glows(object.material) && !outside(object)) object.visible = false })
  const lost = CUTS.filter((_, k) => !hits[k]).map(([from]) => from)
  const { image } = shared.uLight.value, none = new Uint8Array(image.data)
  for (let i = 0; i < none.length; i += 4) none[i] = none[i + 1] = none[i + 2] = 0
  const unlit = new THREE.DataTexture(none, image.width, image.height)
  Object.assign(unlit, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true })
  shared.uLight.value = unlit
  // The sky's light stays as it is: `plates.py` makes night of it, and the page takes that back as the town lights up.
  shared.uFogNear.value.copy(shared.uFogFar.value)
  city.step(5, 0.001)
  const dark = await keep('dark')

  // --- How far, and where ----------------------------------------------------------------------
  const w = Math.round(width * MAP_SHARE), h = Math.round(height * MAP_SHARE)
  const target = new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) })
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(scene, camera)
  const read = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const pass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uDepth: { value: target.depthTexture } }, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform highp sampler2D uDepth; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uDepth, vUv).r, 0.0, 0.0, 1.0); }',
  }))
  pass.frustumCulled = false
  const alone = new THREE.Scene().add(pass)
  renderer.setRenderTarget(read)
  renderer.render(alone, camera)
  const depths = new Float32Array(w * h * 4)
  renderer.readRenderTargetPixels(read, 0, 0, w, h, depths)
  renderer.setRenderTarget(null)

  // --- When: the current runs along the streets from the cathedral's square ------------------------
  const cell = 4, n = 3072 / cell, minX = -1634, minZ = -1499
  const slow = new Float32Array(n * n)
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
    const kind = data.mask[(j * cell + 2) * 3072 + i * cell + 2]
    slow[j * n + i] = kind === 3 ? 0.62 : kind === 0 ? 1 : 3.2
  }
  const arrival = new Float32Array(n * n).fill(1e9), buckets = [[]]
  const start = Math.floor((-8 - minZ) / cell) * n + Math.floor((-62 - minX) / cell)
  arrival[start] = 0
  buckets[0].push(start)
  for (let b = 0; b < buckets.length; b += 1) for (const at of buckets[b] ?? []) {
    if (Math.floor(arrival[at] / cell) !== b) continue
    const x = at % n, z = (at - x) / n
    for (let dz = -1; dz <= 1; dz += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if ((!dx && !dz) || x + dx < 0 || z + dz < 0 || x + dx >= n || z + dz >= n) continue
      const to = at + dz * n + dx, cost = Math.fround(arrival[at] + cell * Math.hypot(dx, dz) * (slow[at] + slow[to]) / 2)
      if (cost >= arrival[to]) continue
      arrival[to] = cost
      ;(buckets[Math.floor(cost / cell)] ??= []).push(to)
    }
  }
  const inside = (polygon, x, z) => {
    let odd = false
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const [ax, az] = polygon[i], [bx, bz] = polygon[j]
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd
    }
    return odd
  }
  const near = (polygon, x, z, by) => [[0, 0], [by, 0], [-by, 0], [0, by], [0, -by]].some(([dx, dz]) => inside(polygon, x + dx, z + dz))
  /** When the current gets to a place: one stretch of street after another, not a ring that grows. */
  const reaches = (x, z) => {
    const i = Math.floor((x - minX) / cell), j = Math.floor((z - minZ) / cell)
    let late = i >= 0 && j >= 0 && i < n && j < n ? arrival[j * n + i] : 1e9
    if (late > 1e8) late = 1500 + Math.hypot(x, z) * 0.8
    return late + (drift(x / 70, z / 70) - 0.42) * 260 * Math.min(1, late / 260)
  }
  // A lamp lights all of its pool at once, and what a monument has turned on it comes on for the whole of it.
  const lamps = [], byCell = new Map(), REACH = 30
  for (let i = 0; i < data.lamps.length; i += 5) {
    const x = data.lamps[i], z = data.lamps[i + 1], key = `${Math.floor(x / REACH)},${Math.floor(z / REACH)}`
    lamps.push([x, z, reaches(x, z) + hash(x, z) * 45])
    byCell.get(key)?.push(lamps.length - 1) ?? byCell.set(key, [lamps.length - 1])
  }
  const pool = (x, z) => {
    let best = null, least = REACH * REACH
    for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) for (const k of byCell.get(`${Math.floor(x / REACH) + i},${Math.floor(z / REACH) + j}`) ?? []) {
      const far = (lamps[k][0] - x) ** 2 + (lamps[k][1] - z) ** 2
      if (far < least) { least = far; best = lamps[k] }
    }
    return best ? best[2] : reaches(x, z)
  }
  const monuments = Object.entries(data.index.plans).map(([name, [polygon]]) => {
    const xs = polygon.map(([x]) => x), zs = polygon.map(([, z]) => z), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    return { name, polygon, box, late: reaches((box[0] + box[1]) / 2, (box[2] + box[3]) / 2) }
  })

  // Monteagudo stands farther than any plan reaches: known by where it is looked for.
  let foot = null
  scene.traverse(({ material }) => { foot ??= material?.uniforms?.uFoot?.value ?? null })
  const rock = foot && foot.clone().sub(camera.position).normalize()

  const small = (bitmap) => {
    const two = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })
    two.imageSmoothingQuality = 'high'
    two.drawImage(bitmap, 0, 0, w, h)
    return two.getImageData(0, 0, w, h).data
  }
  const litPixels = small(lit), darkPixels = small(dark)
  const when = new Float32Array(w * h), away = new Uint8Array(w * h), weight = new Float32Array(w * h), sky = new Uint8Array(w * h)
  const back = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(), p = new THREE.Vector3(), eye = camera.position
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const at = y * w + x, depth = depths[((h - 1 - y) * w + x) * 4]
    p.set(((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2, Math.min(depth, 0.999999) * 2 - 1).applyMatrix4(back)
    let far = p.distanceTo(eye)
    if (depth >= 0.999999) {
      // The plain and the sierras are painted, not built: the ray says where they would be.
      const way = p.sub(eye).normalize()
      far = way.y < -0.0004 ? Math.min(20000, eye.y / -way.y) : 20000
      sky[at] = way.y >= -0.0004 ? 1 : 0
      p.copy(eye).addScaledVector(way, far)
    }
    away[at] = Math.round(Math.min(1, Math.max(0, Math.log(far / NEAR) / Math.log(FAR / NEAR))) * 255)
    let late = depth < 0.999999 ? pool(p.x, p.z) : reaches(p.x, p.z)
    if (rock && depth < 0.999999 && far > 3000 && p.clone().sub(eye).normalize().dot(rock) > 0.994) late = -600
    if (depth < 0.999999 && p.y > 2) for (const { name, polygon, box, late: own } of monuments) {
      if (p.x < box[0] - 6 || p.x > box[1] + 6 || p.z < box[2] - 6 || p.z > box[3] + 6 || !near(polygon, p.x, p.z, 5)) continue
      // The cathedral is the first of the town, from its steps to the lantern; the rest fill from the ground, the tall ones slowly.
      late = name === 'catedral' ? -420 + p.y * 4 : own + p.y * (name === 'fuertes' ? 9 : 2)
      break
    }
    when[at] = late
    const gain = (k) => Math.max(0, litPixels[at * 4 + k] - darkPixels[at * 4 + k])
    weight[at] = sky[at] ? 0 : 6 + gain(0) + gain(1) + gain(2)
  }
  // Even light for even progress: what has come on by half way is half of what there is.
  const sorted = Array.from(when.keys()).filter((at) => !sky[at]).sort((a, b) => when[a] - when[b])
  let sum = 0, total = 0
  for (const at of sorted) total += weight[at]
  const order = new Uint8Array(w * h)
  for (const at of sorted) { sum += weight[at]; order[at] = Math.round((sum / total) * 255) }
  // Only its brightest points are read there; the rest of the sky warms all at once.
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (sky[y * w + x]) {
    const dx = (x / w - 0.5) * (w / h), dy = 0.25 - y / h
    order[y * w + x] = Math.round(255 * Math.min(0.9, 0.18 + 0.55 * Math.hypot(dx, dy)))
  }
  const sheet = new OffscreenCanvas(w, h * 2), two = sheet.getContext('2d'), out = two.createImageData(w, h * 2)
  for (let at = 0; at < w * h; at += 1) {
    out.data.set([order[at], order[at], order[at], 255], at * 4)
    out.data.set([away[at], away[at], away[at], 255], (w * h + at) * 4)
  }
  two.putImageData(out, 0, 0)
  await post(`map-${shape}.png`, await sheet.convertToBlob({ type: 'image/png' }))
  return { lost, eye: eye.toArray(), fov: camera.fov, aspect: camera.aspect, cars: scene.children.length, size: [canvas.width, canvas.height] }
}
