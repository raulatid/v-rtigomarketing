/** The barest show that honours the contract: a lit board before the camera. For a building whose own show is not ready. */
import * as THREE from 'three'
import { Board, fit, siteType, wrap } from './board'
import { GATES, type Venue, type VenueHost, type VenueId } from './venue'

export async function openPlain<T>(id: VenueId, host: VenueHost<T>, words: (item: T) => [string, string]): Promise<Venue> {
  const type = await siteType(), gate = GATES[id], board = new Board(1600, 900, host.renderer)
  const material = new THREE.MeshBasicMaterial({ map: board.texture, side: THREE.DoubleSide, toneMapped: false })
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), material), eye = new THREE.Vector3(...gate.at), look = new THREE.Vector3(...gate.look)
  plate.position.lerpVectors(eye, look, Math.min(1, 15 / eye.distanceTo(look)))
  plate.lookAt(eye)
  host.scene.add(plate)
  let index = 0, left = false
  const show = (wanted: number): void => {
    index = ((wanted % host.items.length) + host.items.length) % host.items.length
    const [title, body] = words(host.items[index]!)
    board.paint((pen, w, h) => {
      pen.fillStyle = '#0b0e16'
      pen.fillRect(0, 0, w, h)
      pen.fillStyle = '#fff'
      const size = fit(pen, title, w - 240, 2, 130, (s) => `500 ${s}px ${type.display}`)
      const lines = wrap(pen, title, w - 240)
      lines.forEach((line, i) => pen.fillText(line, 120, 260 + i * size * 1.1))
      pen.font = `400 48px ${type.text}`
      wrap(pen, body, w - 240).slice(0, 5).forEach((line, i) => pen.fillText(line, 120, 300 + lines.length * size * 1.1 + i * 66))
    })
    host.onShow(index)
  }
  show(0)
  return {
    indoors: null,
    step: () => { host.camera.position.copy(eye); host.camera.lookAt(look) },
    go: show, turn: () => {}, release: () => {}, press: () => host.onChoose(index), over: () => true,
    leave: () => { left = true },
    get left() { return left },
    dispose: () => { host.scene.remove(plate); plate.geometry.dispose(); material.dispose(); board.texture.dispose() },
  }
}
