/** The round map: heading up, its north on the rim. */
import { MAP_MIN, MAP_SIZE } from '../city/format'

const SCALE = 0.5
const COLOURS = [[52, 58, 70], [24, 28, 37], [32, 66, 96], [104, 112, 128]] as const

export function drawCityMap(mask: Uint8Array): HTMLCanvasElement {
  const size = MAP_SIZE * SCALE
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')!
  const image = context.createImageData(size, size)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const colour = COLOURS[mask[(y / SCALE) * MAP_SIZE + x / SCALE]!] ?? COLOURS[0]
      image.data.set([colour[0], colour[1], colour[2], 255], (y * size + x) * 4)
    }
  }
  context.putImageData(image, 0, 0)
  return canvas
}

export function paintMinimap(canvas: HTMLCanvasElement, map: HTMLCanvasElement, x: number, z: number, yaw: number): void {
  const context = canvas.getContext('2d')
  if (!context) return
  const { width } = canvas, half = width / 2, zoom = width / 150
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.clearRect(0, 0, width, width)
  context.save()
  context.beginPath()
  context.arc(half, half, half - width * 0.02, 0, 7)
  context.clip()
  context.fillStyle = '#181c25'
  context.fillRect(0, 0, width, width)
  context.translate(half, half * 1.12)
  // Heading up: yaw 0 looks south, which is down on the map.
  context.rotate(yaw + Math.PI)
  context.scale(zoom, zoom)
  context.drawImage(map, MAP_MIN.x - x, MAP_MIN.z - z, MAP_SIZE, MAP_SIZE)
  context.restore()
  // Whoever rides.
  context.save()
  context.translate(half, half * 1.12)
  context.fillStyle = '#fff'
  context.beginPath()
  context.moveTo(0, -width * 0.062)
  context.lineTo(width * 0.042, width * 0.045)
  context.lineTo(0, width * 0.02)
  context.lineTo(-width * 0.042, width * 0.045)
  context.fill()
  context.restore()
  context.lineWidth = width * 0.014
  context.strokeStyle = 'rgba(255,255,255,0.55)'
  context.beginPath()
  context.arc(half, half, half - width * 0.02, 0, 7)
  context.stroke()
  const nx = half + Math.sin(yaw + Math.PI) * (half - width * 0.09), ny = half - Math.cos(yaw + Math.PI) * (half - width * 0.09)
  context.fillStyle = '#fff'
  context.font = `700 ${Math.round(width * 0.1)}px "Avenir Next", Arial, sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText('N', nx, ny)
}
