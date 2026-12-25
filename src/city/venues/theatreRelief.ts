/** Two sheets painted by hand, stroke by stroke: the carving and castings of the house, and its painted ceiling. */
import * as THREE from 'three'
import { handOverPicture, seeded, wipe } from '../shape'

type Pen = CanvasRenderingContext2D
const BANDS = 8

/** A rounded moulding along a path: wide and low first, narrow and high last. */
function ridge(pen: Pen, width: number, draw: () => void, top = 1): void {
  for (const [w, h] of [[1, 0.3], [0.74, 0.55], [0.48, 0.8], [0.22, 1]] as const) {
    const grey = Math.round(255 * h * top)
    pen.strokeStyle = pen.fillStyle = `rgb(${grey},${grey},${grey})`
    pen.lineWidth = width * w
    pen.beginPath()
    draw()
    pen.stroke()
  }
}
function boss(pen: Pen, x: number, y: number, r: number, top = 1): void {
  for (const [k, h] of [[1, 0.32], [0.8, 0.58], [0.56, 0.82], [0.3, 1]] as const) {
    const grey = Math.round(255 * h * top)
    pen.fillStyle = `rgb(${grey},${grey},${grey})`
    pen.beginPath()
    pen.arc(x, y, r * k, 0, Math.PI * 2)
    pen.fill()
  }
}
/** A leaf from its stalk, fat in the middle and with its rib. */
function leaf(pen: Pen, x: number, y: number, angle: number, length: number, fat: number, top = 1): void {
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  for (const [k, h] of [[1, 0.3], [0.72, 0.6], [0.42, 0.9]] as const) {
    const grey = Math.round(255 * h * top)
    pen.fillStyle = `rgb(${grey},${grey},${grey})`
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.quadraticCurveTo(length * 0.45, -fat * k, length * (0.6 + 0.4 * k), 0)
    pen.quadraticCurveTo(length * 0.45, fat * k, 0, 0)
    pen.fill()
  }
  pen.restore()
}
const curl = (pen: Pen, x: number, y: number, r: number, from: number, way: 1 | -1): void => {
  for (let k = 0; k <= 26; k += 1) {
    const a = from + way * (k / 26) * Math.PI * 3.1, s = r * (1 - k / 30)
    pen[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * s, y + Math.sin(a) * s)
  }
}

export function paintRelief(size: number, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, S = 1024, B = S / BANDS
  canvas.width = canvas.height = size
  pen.scale(size / S, size / S)
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, S, S)
  pen.globalCompositeOperation = 'lighten'
  pen.lineCap = pen.lineJoin = 'round'
  /** Draws a motif all along a band, and once more over the seam. */
  const band = (k: number, step: number, draw: (i: number) => void): void => {
    pen.save()
    pen.beginPath()
    pen.rect(0, S - (k + 1) * B, S, B)
    pen.clip()
    pen.translate(0, S - k * B)
    for (let i = -1; i <= S / step; i += 1) { pen.save(); pen.translate(i * step, 0); draw(i); pen.restore() }
    pen.restore()
  }
  // Cast iron, gilded: a palmette over crossed scrolls between two rails.
  band(0, 128, () => {
    ridge(pen, 8, () => { pen.moveTo(0, -6); pen.lineTo(128, -6); pen.moveTo(0, -122); pen.lineTo(128, -122); pen.moveTo(0, -40); pen.lineTo(128, -40) })
    for (const x of [0, 64]) {
      ridge(pen, 7, () => { pen.moveTo(x + 32, -8); pen.lineTo(x + 32, -120) })
      ridge(pen, 6, () => { curl(pen, x + 15, -24, 13, 0, 1); curl(pen, x + 49, -24, 13, Math.PI, -1) })
      ridge(pen, 6.5, () => { curl(pen, x + 14, -58, 15, 0, -1); curl(pen, x + 50, -58, 15, Math.PI, 1) })
      for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) leaf(pen, x + 32, -72, a - Math.PI / 2, 44 - Math.abs(a) * 14, 8)
      for (const a of [-0.6, 0, 0.6]) leaf(pen, x, -84, a - Math.PI / 2, 34 - Math.abs(a) * 10, 6)
      boss(pen, x + 32, -70, 9)
      boss(pen, x, -82, 6)
      boss(pen, x + 32, -40, 8)
    }
  })
  // Acanthus running along a frieze.
  band(1, 256, () => {
    for (const [x, way] of [[64, 1], [192, -1]] as const) {
      ridge(pen, 13, () => curl(pen, x, -64, 44, way > 0 ? Math.PI : Math.PI, way))
      ridge(pen, 10, () => { pen.moveTo(x - 64, -64 - way * 30); pen.quadraticCurveTo(x - 54, -64 + way * 20, x - 40, -64) })
      for (let k = 0; k < 7; k += 1) { const a = Math.PI + way * (0.5 + k * 0.62); leaf(pen, x + Math.cos(a) * 40, -64 + Math.sin(a) * 40, a + way * 0.9, 26, 9) }
      boss(pen, x, -64, 11)
      for (let k = 0; k < 5; k += 1) leaf(pen, x, -64, (k / 5) * Math.PI * 2, 19, 7)
    }
  })
  // Egg and dart over a string of beads.
  band(2, 32, () => {
    for (const [r, h] of [[13, 0.35], [10.5, 0.65], [7, 1]] as const) { const g = Math.round(255 * h); pen.fillStyle = `rgb(${g},${g},${g})`; pen.beginPath(); pen.ellipse(16, -84, r, r * 1.9, 0, 0, Math.PI * 2); pen.fill() }
    ridge(pen, 6, () => { pen.moveTo(0, -112); pen.lineTo(0, -62) })
    boss(pen, 8, -26, 8)
    boss(pen, 24, -26, 8)
    ridge(pen, 7, () => { pen.moveTo(0, -46); pen.lineTo(32, -46); pen.moveTo(0, -6); pen.lineTo(32, -6); pen.moveTo(0, -122); pen.lineTo(32, -122) })
  })
  // A garland of leaves and roses, hung along its length.
  band(3, 128, (i) => {
    ridge(pen, 8, () => { pen.moveTo(0, -64); pen.bezierCurveTo(40, -86, 88, -42, 128, -64) })
    for (let k = 0; k < 8; k += 1) { const x = k * 16, side = k % 2 ? 1 : -1; leaf(pen, x, -64, side * (0.75 + 0.2 * Math.sin(k + i)), 44, 13); leaf(pen, x + 6, -64, -side * 0.6, 34, 10) }
    for (const [x, r] of [[34, 21], [98, 16]] as const) {
      for (let k = 0; k < 7; k += 1) { const a = (k / 7) * Math.PI * 2; boss(pen, x + Math.cos(a) * r * 0.75, -64 + Math.sin(a) * r * 0.75, r * 0.52, 0.9) }
      boss(pen, x, -64, r * 0.55)
    }
  })
  // The border of the ceiling: gilded cartouches with their plaque, on red, between branches.
  band(4, 256, () => {
    ridge(pen, 9, () => { pen.moveTo(0, -7); pen.lineTo(256, -7); pen.moveTo(0, -121); pen.lineTo(256, -121) }, 0.9)
    ridge(pen, 13, () => { pen.roundRect(62, -92, 132, 56, 10) })
    pen.fillStyle = 'rgb(118,118,118)'
    pen.fillRect(70, -85, 116, 42)
    for (const [x, way] of [[62, 1], [194, -1]] as const) for (const y of [-94, -34]) { ridge(pen, 8, () => curl(pen, x, y, 17, way > 0 ? 0 : Math.PI, y < -60 ? way as 1 | -1 : -way as 1 | -1)); for (const a of [2.4, 3.1, 3.8]) leaf(pen, x, y, way > 0 ? a : a + Math.PI, 26, 8) }
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { leaf(pen, 128, -94, a - Math.PI / 2, 22, 7); leaf(pen, 128, -34, a + Math.PI / 2, 22, 7) }
    for (let k = 0; k < 8; k += 1) leaf(pen, 0, -64, (k / 8) * Math.PI * 2 + 0.2, 36, 9)
    for (let k = 0; k < 8; k += 1) leaf(pen, 256, -64, (k / 8) * Math.PI * 2 + 0.2, 36, 9)
    boss(pen, 0, -64, 12)
    boss(pen, 256, -64, 12)
  })
  // Palmettes in a row, the crest of the arch.
  band(5, 64, () => {
    for (const a of [-1.25, -0.8, -0.4, 0, 0.4, 0.8, 1.25]) leaf(pen, 32, -34, a - Math.PI / 2, 78 - Math.abs(a) * 30, 10)
    ridge(pen, 9, () => { pen.moveTo(0, -14); pen.lineTo(64, -14) })
    ridge(pen, 7, () => { curl(pen, 14, -36, 12, 0, 1); curl(pen, 50, -36, 12, Math.PI, -1) })
    boss(pen, 32, -34, 11)
  })
  // A fringe: a braid and its threads.
  const random = seeded(7)
  band(6, 8, () => { ridge(pen, 7, () => { pen.moveTo(4, -2); pen.lineTo(4 + random() * 2 - 1, -86) }, 0.55 + random() * 0.45) })
  band(6, 32, () => { ridge(pen, 9, () => { pen.moveTo(0, -92); pen.lineTo(16, -112); pen.lineTo(32, -92) }); ridge(pen, 7, () => { pen.moveTo(0, -121); pen.lineTo(32, -121); pen.moveTo(0, -88); pen.lineTo(32, -88) }) })
  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = anisotropy
  return handOverPicture(texture)
}

/** Where each picture is on the painted sheet: from left and from below, and its size, in shares. */
export const PICTURE = { ceiling: [0, 0, 2 / 3, 1], panel: [2 / 3, 0.75, 1 / 3, 0.25], left: [2 / 3, 0.5, 1 / 6, 0.25], right: [5 / 6, 0.5, 1 / 6, 0.25], portraits: [2 / 3, 0, 1 / 3, 0.5] } as const

const FLESH = ['#d9b08e', '#c99a78', '#e3c3a2'], ROBES = ['#ddd5bd', '#c79580', '#9db09c', '#bba673', '#b08a86', '#8ea19b', '#e6dfc8']
const shaded = (hex: string, by: number): string => {
  const n = parseInt(hex.slice(1), 16), mix = (c: number): number => Math.round(by > 0 ? c + (255 - c) * by : c * (1 + by))
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`
}
/** A figure and its cloth, in the few strokes that are left of it twelve metres below. Upright at angle 0, `size` from head to foot. */
function body(pen: Pen, x: number, y: number, size: number, angle: number, random: () => number): void {
  const pick = (list: readonly string[]): string => list[Math.floor(random() * list.length)]!
  const skin = pick(FLESH), robe = pick(ROBES), wild = (by: number): number => (random() - 0.5) * by, way = random() < 0.5 ? 1 : -1
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  pen.scale(size * way, size)
  pen.lineCap = pen.lineJoin = 'round'
  /** A mass of cloth, with its folds running down it. */
  const cloth = (colour: string, from: readonly [number, number], to: readonly [number, number], fat: number): void => {
    const [ax, ay] = from, [bx, by] = to, nx = -(by - ay), ny = bx - ax, mx = (ax + bx) / 2 + wild(0.14), my = (ay + by) / 2 + wild(0.14)
    pen.fillStyle = colour
    pen.beginPath()
    pen.moveTo(ax, ay)
    pen.quadraticCurveTo(mx + nx * fat, my + ny * fat, bx + nx * fat * 0.7, by + ny * fat * 0.7)
    pen.quadraticCurveTo(bx, by + 0.03, bx - nx * fat * 0.6, by - ny * fat * 0.6)
    pen.quadraticCurveTo(mx - nx * fat, my - ny * fat, ax, ay)
    pen.fill()
    for (let k = -3; k <= 3; k += 1) {
      pen.strokeStyle = shaded(colour, k % 2 ? -0.34 : 0.34)
      pen.globalAlpha = 0.22
      pen.lineWidth = 0.05
      pen.beginPath()
      pen.moveTo(ax, ay)
      pen.quadraticCurveTo(mx + nx * fat * k * 0.24, my + ny * fat * k * 0.24, bx + nx * fat * k * 0.2, by + ny * fat * k * 0.2)
      pen.stroke()
    }
    pen.globalAlpha = 1
  }
  const limb = (width: number, ...points: (readonly [number, number])[]): void => {
    for (const [w, tone, off] of [[width, -0.22, 0.008], [width * 0.72, 0, 0], [width * 0.3, 0.3, -0.012]] as const) {
      pen.strokeStyle = shaded(skin, tone)
      pen.lineWidth = w
      pen.beginPath()
      points.forEach(([px, py], i) => { if (i) pen.lineTo(px + off, py); else pen.moveTo(px + off, py) })
      pen.stroke()
    }
  }
  pen.globalAlpha = 0.8
  cloth(pick(ROBES), [0.02, 0.2], [-0.38 + wild(0.24), 0.5 + wild(0.4)], 0.26)
  limb(0.07, [0.04, 0.5], [0.16 + wild(0.1), 0.72], [0.1 + wild(0.1), 0.95])
  limb(0.045, [-0.07, 0.2], [-0.22 + wild(0.1), 0.3 + wild(0.1)], [-0.3 + wild(0.14), 0.16 + wild(0.2)])
  limb(0.15, [0, 0.2], [0.015, 0.42])
  cloth(robe, [0.0, 0.3], [0.06 + wild(0.24), 0.92 + wild(0.14)], 0.24)
  limb(0.045, [0.07, 0.2], [0.21 + wild(0.1), 0.12 + wild(0.14)], [0.31 + wild(0.12), 0.0 + wild(0.24)])
  limb(0.05, [0, 0.16], [0.004, 0.1])
  pen.fillStyle = pick(['#3d281b', '#5e412a', '#2a1b13'])
  pen.beginPath(); pen.ellipse(-0.012, 0.035, 0.062, 0.066, 0, 0, 7); pen.fill()
  pen.fillStyle = skin
  pen.beginPath(); pen.ellipse(0.018, 0.052, 0.042, 0.054, 0.1, 0, 7); pen.fill()
  pen.restore()
}
/** Takes the edge off what has just been painted: brushes leave none. */
function soften(pen: Pen, canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number, by: number): void {
  const half = document.createElement('canvas'), unit = canvas.height / 1024
  half.width = Math.round((w * unit) / by)
  half.height = Math.round((h * unit) / by)
  half.getContext('2d')!.drawImage(canvas, x * unit, y * unit, w * unit, h * unit, 0, 0, half.width, half.height)
  pen.globalAlpha = 0.75
  pen.drawImage(half, x, y, w, h)
  wipe(half)
  pen.globalAlpha = 1
}
function sky(pen: Pen, w: number, h: number, random: () => number, tones: readonly string[], n: number): void {
  for (let k = 0; k < n; k += 1) {
    const x = random() * w, y = random() * h, r = (0.06 + random() * 0.16) * w, puff = pen.createRadialGradient(x, y, 0, x, y, r)
    const tone = tones[Math.floor(random() * tones.length)]!, puffs = [tone, tone.replace(/,[^,]*\)$/, ',0)')]
    puff.addColorStop(0, puffs[0]!)
    puff.addColorStop(1, puffs[1]!)
    pen.fillStyle = puff
    pen.save()
    pen.translate(0, y * 0.45)
    pen.scale(1, 0.55)
    pen.fillRect(x - r, y - r, r * 2, r * 2)
    pen.restore()
  }
}

export function paintPictures(size: number, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, random = seeded(1862)
  canvas.width = size * 1.5
  canvas.height = size
  pen.scale(size / 1024, size / 1024)
  /** A picture with its origin at the top left, clipped to its frame. */
  const frame = (x: number, y: number, w: number, h: number, draw: () => void): void => { pen.save(); pen.beginPath(); pen.rect(x, y, w, h); pen.clip(); pen.translate(x, y); draw(); pen.restore() }
  // The ceiling: a green sky at the end of the day. The stage is above, on the sheet.
  frame(0, 0, 1024, 1024, () => {
    const air = pen.createRadialGradient(500, 330, 40, 512, 480, 720)
    air.addColorStop(0, '#d3e0c0')
    air.addColorStop(0.35, '#9fbfa6')
    air.addColorStop(0.7, '#8f9d78')
    air.addColorStop(1, '#6d6844')
    pen.fillStyle = air
    pen.fillRect(0, 0, 1024, 1024)
    sky(pen, 1024, 1024, random, ['rgba(228,214,176,.34)', 'rgba(150,190,176,.34)', 'rgba(206,178,132,.3)', 'rgba(240,234,208,.36)', 'rgba(120,130,98,.2)'], 110)
    // The great swirl of the muses, its cloth white and rose.
    pen.strokeStyle = 'rgba(247,240,222,.75)'
    for (let k = 0; k < 9; k += 1) { pen.lineWidth = 16 - k; pen.beginPath(); pen.moveTo(430 + k * 22, 200 + k * 7); pen.bezierCurveTo(560 + k * 9, 130 + k * 22, 640 - k * 12, 300, 480 + k * 14, 420 - k * 6); pen.stroke() }
    for (let k = 0; k < 24; k += 1) { const a = k * 0.72, r = 34 + k * 7.5; body(pen, 512 + Math.cos(a) * r * 1.2, 300 + Math.sin(a) * r, 118 - k * 1.2, a + random() * 1.4, random) }
    // Others far off, alone or in pairs.
    for (const [x, y, s, a] of [[230, 520, 88, 1.2], [280, 552, 80, 0.4], [760, 560, 92, 2.2], [812, 600, 76, 1.1], [520, 742, 104, 1.7], [330, 760, 70, 2.6], [690, 800, 66, 0.8], [840, 380, 84, 2]] as const) body(pen, x, y, s, a, random)
    // Three girls among prickly pears, and the branches over them.
    for (let k = 0; k < 44; k += 1) { const x = 60 + random() * 330, y = 60 + random() * 90 + Math.abs(x - 230) * 0.12; pen.fillStyle = ['#3d5a3c', '#5d7a4a', '#2f4630', '#6f8a56'][k % 4]!; pen.beginPath(); pen.ellipse(x, y, 17 + random() * 13, 11 + random() * 8, random() * 3, 0, 7); pen.fill() }
    for (const [x, y, a] of [[150, 40, 0.15], [222, 62, -0.12], [296, 44, 0.2]] as const) body(pen, x, y, 168, a, random)
    pen.strokeStyle = '#3b3423'
    for (let k = 0; k < 13; k += 1) { pen.globalAlpha = 0.6; pen.lineWidth = 4.4 - k * 0.28; pen.beginPath(); pen.moveTo(0, 60 + k * 14); pen.bezierCurveTo(90, 70 + k * 22, 160 + k * 8, 150 + k * 16, 260 + random() * 160, 190 + k * 13 + random() * 60); pen.stroke() }
    pen.globalAlpha = 1
    for (let k = 0; k < 150; k += 1) { pen.fillStyle = k % 5 ? '#445537' : '#d8a59b'; pen.beginPath(); pen.ellipse(random() * 400, 110 + random() * 210, 7, 4, random() * 3, 0, 7); pen.fill() }
    // Roses strewn along the far side.
    for (let k = 0; k < 190; k += 1) { const x = 560 + random() * 420; pen.fillStyle = ['#b98d80', '#d9c9ae', '#7d8a5e', '#a06a6c', '#6b7a52'][k % 5]!; pen.beginPath(); pen.arc(x, 40 + random() * random() * (60 + (x - 560) * 0.3), 3 + random() * 5, 0, 7); pen.fill() }
    soften(pen, canvas, 0, 0, 1024, 1024, 3)
    // A century of smoke.
    const age = pen.createRadialGradient(512, 430, 220, 512, 512, 740)
    age.addColorStop(0, 'rgba(70,50,20,0)')
    age.addColorStop(1, 'rgba(52,38,16,.55)')
    pen.fillStyle = age
    pen.fillRect(0, 0, 1024, 1024)
  })
  frame(1024, 0, 512, 256, () => {
    pen.fillStyle = '#e6d9b2'
    pen.fillRect(0, 0, 512, 256)
    sky(pen, 512, 256, random, ['rgba(255,246,220,.6)', 'rgba(196,208,186,.5)', 'rgba(226,186,150,.4)'], 26)
    for (let k = 0; k < 13; k += 1) body(pen, 40 + k * 36, 62 + Math.sin(k * 1.7) * 26, 150, (random() - 0.5) * 1.5, random)
    for (let k = 0; k < 60; k += 1) { pen.fillStyle = ['#6f8357', '#c9857d', '#efe5cf'][k % 3]!; pen.beginPath(); pen.arc(random() * 512, 214 + random() * 40, 5 + random() * 7, 0, 7); pen.fill() }
  })
  for (const x of [1024, 1280]) frame(x, 256, 256, 256, () => {
    pen.fillStyle = '#ddd0a8'
    pen.fillRect(0, 0, 256, 256)
    sky(pen, 256, 256, random, ['rgba(255,248,226,.6)', 'rgba(178,196,176,.5)'], 14)
    body(pen, 118, 40, 190, x === 1024 ? 0.35 : -0.35, random)
    body(pen, 176, 128, 110, 0.7, random)
  })
  soften(pen, canvas, 1024, 0, 512, 512, 2)
  // Sixteen gentlemen of the stage, in their sepia ovals.
  for (let k = 0; k < 16; k += 1) frame(1024 + (k % 4) * 128, 512 + Math.floor(k / 4) * 128, 128, 128, () => {
    const back = pen.createRadialGradient(56, 48, 6, 64, 64, 84)
    back.addColorStop(0, '#c4b083')
    back.addColorStop(1, '#5e4a2b')
    pen.fillStyle = back
    pen.fillRect(0, 0, 128, 128)
    const lean = (random() - 0.5) * 12
    pen.fillStyle = ['#2a1f18', '#1d2226', '#33201c'][k % 3]!
    pen.beginPath(); pen.ellipse(64, 122, 47, 42, 0, 0, 7); pen.fill()
    pen.fillStyle = '#e8e0cf'
    pen.beginPath(); pen.moveTo(56, 82); pen.lineTo(72, 82); pen.lineTo(64, 106); pen.fill()
    pen.fillStyle = FLESH[k % 3]!
    pen.beginPath(); pen.ellipse(64 + lean * 0.3, 57, 18, 24, lean * 0.02, 0, 7); pen.fill()
    pen.fillStyle = ['#2c1d13', '#4a3524', '#8a8175', '#1a120d'][k % 4]!
    pen.beginPath(); pen.ellipse(64 + lean * 0.3, 42, 20, 14, 0, Math.PI, 0); pen.fill()
    if (k % 3) { pen.beginPath(); pen.ellipse(64 + lean * 0.3, 74, 13, k % 3 === 1 ? 5 : 11, 0, 0, 7); pen.fill() }
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = anisotropy
  return handOverPicture(texture)
}
