import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import type { CityIndex } from './format'
import { FAR_WALL_FRAGMENT, WALL_VERTEX } from './glsl'
import { buildMaquette } from './venues/theatreMaquette'

vi.mock('./folk', () => ({ paintFolk: () => ({ dispose() {} }) }))

describe('the walls of the city', () => {
  it('take two programs on a computer and one on a phone: every one of them stops the first visit as it is drawn for the first time', async () => {
    const { createMaterials, createShared } = await import('./materials')
    for (const [lite, programs] of [[false, 2], [true, 1]] as const) {
      const all = Object.values(createMaterials(createShared(), lite)).filter((one): one is THREE.ShaderMaterial => one instanceof THREE.ShaderMaterial && one.vertexShader === WALL_VERTEX)
      expect(new Set(all).size).toBe(programs)
    }
  })
  it('are cut open on the desk of the theatre by names that they do have', () => {
    const wall = new THREE.ShaderMaterial({ vertexShader: WALL_VERTEX, fragmentShader: FAR_WALL_FRAGMENT }), city = new THREE.Scene(), house = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), wall)
    house.geometry.computeBoundingBox()
    city.add(house)
    const { group } = buildMaquette(city, { farWall: wall, distantWall: wall } as unknown as Parameters<typeof buildMaquette>[1], { at: [0, 0], far: [0, 1], half: [10, 10] })!
    const [{ vertexShader, fragmentShader }] = (group.children[0] as THREE.Mesh<THREE.BufferGeometry, [THREE.ShaderMaterial]>).material
    expect(vertexShader).toContain('uModel * vec4(position.x')
    const known = new Set([...fragmentShader.matchAll(/varying \w+ (\w+);/g)].map(([, name]) => name!))
    for (const [name] of fragmentShader.matchAll(/\bv[A-Z]\w+\b/g)) expect(known).toContain(name)
  })
  it('are drawn in the river with the short one, and go back to the one they had', async () => {
    vi.stubGlobal('requestAnimationFrame', (next: () => void) => setTimeout(next))
    const { createMaterials, createShared } = await import('./materials'), { buildRiver } = await import('./scenery')
    const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
    const materials = createMaterials(createShared()), { farWall, distantWall } = materials, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1.6, 0.3, 4200)
    const { group, reflect } = buildRiver(index, { stones: [], reeds: [] } as unknown as Parameters<typeof buildRiver>[1], materials)
    // By the old bridge, and from low enough for the river to be a mirror (`LOFTY`).
    const houses = [farWall, distantWall].map((material) => new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20).translate(-146, 10, 180), material))
    scene.add(group, ...houses)
    camera.position.set(-302, 40, 313)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
    const written: THREE.Material[] = [], drawn: (THREE.Material | THREE.Material[])[][] = []
    let target: unknown = null
    const renderer = {
      getDrawingBufferSize: (size: THREE.Vector2) => size.set(1440, 900), getRenderTarget: () => target, setRenderTarget: (to: unknown) => { target = to },
      compile: ({ material }: THREE.Mesh) => { expect(target).not.toBeNull(); written.push(material as THREE.Material) }, properties: { get: () => ({ currentProgram: { isReady: () => true } }) },
      getClearAlpha: () => 1, getClearColor: () => {}, setClearColor: () => {}, setScissor: () => {}, setScissorTest: () => {}, clear: () => {}, state: { buffers: { depth: { setMask: () => {} } } },
      render: (what: THREE.Object3D) => { if (what === scene) drawn.push(houses.map(({ material }) => material)) },
    } as unknown as THREE.WebGLRenderer
    reflect(renderer, scene, camera, true)
    await vi.waitFor(() => { reflect(renderer, scene, camera, true); expect(drawn.length).toBeGreaterThan(0) })
    expect(written.filter((one) => (one as THREE.ShaderMaterial).vertexShader === WALL_VERTEX)).toEqual([distantWall])
    expect(drawn[0]).toEqual([distantWall, distantWall])
    expect(houses.map(({ material }) => material)).toEqual([farWall, distantWall])
    vi.unstubAllGlobals()
  })
})
