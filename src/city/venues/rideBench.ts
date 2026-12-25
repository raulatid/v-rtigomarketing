/** For the tests of what one rides in: a city with only what a ride asks of it, and no card. Its plan is read by them: nothing of `src/` that is not a test may touch the disk. */
import * as THREE from 'three'
import type { CityData } from '../cityWorker'
import type { Door, Extra, ExtraHost } from '../extra'
import type { CityIndex } from '../format'
import { SNOW_FRAGMENT, SNOW_VERTEX } from '../glsl'
import type { Materials, Shared } from '../materials'
import type { OpenVenue, VenueHost } from './venue'

const uniform = <T>(value: T): { value: T } => ({ value })
/** Sends all of it to a card that draws nothing, but has the page forget each piece and only then asks how big it is, as the real one does. */
function send(object: THREE.Object3D): void {
  object.traverse((one) => {
    const { geometry, material } = one as THREE.Mesh
    if (!material) return
    for (const attribute of [...Object.values(geometry.attributes), geometry.index]) if (attribute instanceof THREE.BufferAttribute) attribute.onUploadCallback()
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  })
}
/** The city as far as a ride asks for it, with a card that draws nothing: what stands in it for one to press, what opens then, and the name of that in the scene. */
export function bench(index: CityIndex, build: (host: Pick<ExtraHost, 'data' | 'shared' | 'festive' | 'still'>) => Extra & { door: Door }, open: OpenVenue<never>, inside: string) {
  return (still: boolean, wide = 1440, high = 900) => {
    const shared = { uTime: uniform(0), uSnow: uniform(1), uBeam: uniform(new THREE.Vector4()), uBeamTo: uniform(new THREE.Vector3()) } as unknown as Shared
    const materials = { water: new THREE.ShaderMaterial(), sky: { uniforms: { uMoon: uniform(new THREE.Vector3(0.3, 0.5, -0.8).normalize()), uMoonSun: uniform(new THREE.Vector4(0, 0, 0, 0.8)) } } } as unknown as Materials
    const data = { index, wallList: new Float32Array(0) } as unknown as CityData, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, wide / high, 0.3, 4200), said: string[] = []
    const outside = build({ data, shared, festive: true, still })
    // What the bank asks the river for.
    const lights = Object.assign(new THREE.Group(), { name: 'river-lights', userData: { lamps: [[[-120, -4.6, 236], [-121, 0, 240]], [[-140, -4.6, 238], [-141, 0, 242]]] } })
    scene.add(outside.object, new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: SNOW_VERTEX, fragmentShader: SNOW_FRAGMENT, uniforms: { uDrift: uniform(0) } })), lights)
    const renderer = { domElement: { clientWidth: wide, clientHeight: high }, extensions: { has: () => true }, properties: { get: () => ({}) }, compile: () => {}, render: (object: THREE.Object3D) => send(object), getRenderTarget: () => null, setRenderTarget: () => {}, setScissor: () => {}, setScissorTest: () => {} } as unknown as THREE.WebGLRenderer
    const host: VenueHost<never> = { items: [], scene, camera, renderer, materials, shared, data, still, small: false, covered: async () => Infinity, warm: async (object) => send(object), rest: async () => {}, together: () => 99, onShow: () => {}, onChoose: () => {}, onSay: (text) => { said.push(text) } }
    const ride = async () => {
      const gate = outside.door.gate({ x: 0, y: 200, z: 500 }), venue = await open(host)
      camera.position.set(...gate.at)
      camera.lookAt(...gate.look)
      camera.updateMatrixWorld()
      venue.approach?.()
      let seconds = 0
      const go = (long: number, each: () => void = () => {}): void => { for (let t = 0; t < long - 1e-6; t += 1 / 60) { shared.uTime.value = seconds += 1 / 60; venue.step(1 / 60, seconds); each() } }
      return { venue, go, inside: scene.getObjectByName(inside)! }
    }
    return { scene, camera, shared, said, ride, outside, snow: scene.children.find((one) => one instanceof THREE.Points)! }
  }
}
/** Where a point of the machine is in the picture, -1 to 1 both ways. */
export const shown = (at: THREE.Vector3, camera: THREE.Camera): THREE.Vector3 => at.clone().project(camera)
