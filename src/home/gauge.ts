/**
 * How the city goes on the device it is seen on, for whoever is looking after it: `?medir` in the address puts it in a corner,
 * so that a photograph of a telephone's screen tells what is slow there. Nothing of it leaves the device.
 */
import type { City } from '../city/createCity'

const WINDOW = 180

export function openGauge(city: City, opened: number): () => void {
  const box = document.createElement('pre'), gl = city.renderer.getContext()
  box.style.cssText = 'position:fixed;left:8px;top:84px;z-index:2147483647;margin:0;padding:8px 10px;font:12px/1.45 ui-monospace,Menlo,monospace;color:#fff;background:rgb(0 0 0/.72);pointer-events:none;white-space:pre'
  document.body.append(box)
  const card = gl.getExtension('WEBGL_debug_renderer_info'), name = card ? String(gl.getParameter(card.UNMASKED_RENDERER_WEBGL)) : '?'
  const gaps: number[] = []
  let before = 0, frame = 0, told = 0
  let whole = 0
  void city.finish().then(() => { whole = performance.now() })
  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick)
    if (before) gaps.push(now - before)
    before = now
    if (gaps.length > WINDOW) gaps.shift()
    if (now - told < 500 || gaps.length < 10) return
    told = now
    const sorted = [...gaps].sort((a, b) => a - b), mean = gaps.reduce((sum, one) => sum + one, 0) / gaps.length
    const { calls, triangles } = city.renderer.info.render, { width, height } = city.renderer.domElement
    box.textContent = [
      `${(1000 / mean).toFixed(0)} imágenes/s (las peores, ${sorted[Math.floor(sorted.length * 0.95)]!.toFixed(0)} ms)`,
      `abrió en ${(opened / 1000).toFixed(1)} s, todo en ${whole ? `${(whole / 1000).toFixed(1)} s` : '…'}`,
      `${width}x${height} = ${((width * height) / 1e6).toFixed(2)} MP`,
      `${calls} piezas, ${Math.round(triangles / 1000)}k triángulos`,
      `pantalla ${screen.width}x${screen.height} @${devicePixelRatio}`,
      name.slice(0, 44),
    ].join('\n')
  }
  frame = requestAnimationFrame(tick)
  return () => { cancelAnimationFrame(frame); box.remove() }
}
