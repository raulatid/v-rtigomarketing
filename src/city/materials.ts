import * as THREE from 'three'
import {
  BANK_VERTEX, BULB_FRAGMENT, BULB_VERTEX, FAR_WALL_FRAGMENT, GROUND_FRAGMENT,
  GROUND_VERTEX, LEAF_FRAGMENT, LEAF_VERTEX, MONUMENT_FRAGMENT, MONUMENT_VERTEX, PROP_FRAGMENT, PROP_VERTEX, ROOF_FRAGMENT, ROOF_VERTEX, SKY_FRAGMENT, SKY_VERTEX, SNOW_FRAGMENT, SNOW_VERTEX, TRACK_FRAGMENT, TRACK_VERTEX,
  WALL_VERTEX, WATER_FRAGMENT,
} from './glsl'
import { paintFolk } from './folk'
import { MAP_MIN } from './format'
import { NIGHT, NIGHT_AIR } from './nightSky'
import { rooftopMaterial } from './rooftops'
import { VEHICLE_FRAGMENT, VEHICLE_VERTEX } from './vehicleShader'
import { Sparing } from './sparing'

/** One set of uniforms for the whole city: written once a frame, read by every material. */
export function createShared() {
  return {
    uLight: { value: null as THREE.Texture | null },
    uSurface: { value: null as THREE.Texture | null },
    uSigns: { value: null as THREE.Texture | null },
    uNoise: { value: null as THREE.Texture | null },
    uFacade: { value: null as THREE.Texture | null },
    /** Who is at home, behind the lit windows. */
    uFolk: { value: paintFolk() },
    uAerial: { value: null as THREE.Texture | null },
    uLeaves: { value: null as THREE.Texture | null },
    uMapMin: { value: new THREE.Vector2(MAP_MIN.x, MAP_MIN.z) },
    uTime: { value: 0 },
    uHeight: { value: 900 },
    uSnow: { value: 1 },
    uSkyLight: { value: new THREE.Vector3(...NIGHT) },
    uFogNear: { value: new THREE.Vector3(...NIGHT_AIR.near) },
    uFogFar: { value: new THREE.Vector3(...NIGHT_AIR.far) },
    uFogDensity: { value: NIGHT_AIR.density as number },
    uBeam: { value: new THREE.Vector4(0, -100, 0, 0) },
    uBeamTo: { value: new THREE.Vector3(0, 0, 1) },
  }
}
export type Shared = ReturnType<typeof createShared>

/** What can be seen through covers as many samples of a pixel as it would. The blending keeps its alpha out of the canvas. */
export const LACED: THREE.ShaderMaterialParameters & { defines: Record<string, string> } = {
  side: THREE.DoubleSide, defines: { COVERED: '' }, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
}

export function createMaterials(shared: Shared, lite = false) {
  const make = (vertexShader: string, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) =>
    new THREE.ShaderMaterial({ ...extra, uniforms: { ...shared, ...extra.uniforms }, vertexShader, fragmentShader })
  const prop = (defines: Record<string, string>) => {
    const material = make(PROP_VERTEX, PROP_FRAGMENT, { side: THREE.DoubleSide })
    material.defines = { SNOWY: '1.0', GLOSS: '0.0', ...defines }
    return material
  }
  /** For the tiles that begin where nothing hung on a front can be told any more; and in LITE, a phone's city, for all of them: one short program, and the long ones never built. */
  const distantWall = make(WALL_VERTEX, FAR_WALL_FRAGMENT, { side: THREE.DoubleSide, defines: lite ? { DISTANT: '', LITE: '' } : { DISTANT: '' } })
  const farWall = lite ? distantWall : make(WALL_VERTEX, FAR_WALL_FRAGMENT, { side: THREE.DoubleSide })
  // Nobody ever sees a street or a roof from underneath: half of their triangles stop here.
  const farGround = make(GROUND_VERTEX, GROUND_FRAGMENT)
  farGround.defines = { DISTANT: '' }
  /** Stone without a hole in it: a single `discard`, or an alpha, and the graphics card gives up leaving out what is behind and draws it all. */
  const monument = make(MONUMENT_VERTEX, MONUMENT_FRAGMENT, { side: THREE.DoubleSide, defines: { SOLID: '' } })
  /** The same, for what stands too far off to tell its pores, what is behind a pane or who is in the hall. */
  const monumentFar = make(MONUMENT_VERTEX, MONUMENT_FRAGMENT, { side: THREE.DoubleSide, defines: { SOLID: '', DISTANT: '' } })
  /** Railings, balusters and hedges. */
  const laced = (defines: Record<string, string>): THREE.ShaderMaterial => make(MONUMENT_VERTEX, MONUMENT_FRAGMENT, { ...LACED, defines: { ...LACED.defines, ...defines } })
  farWall.addEventListener('dispose', () => shared.uFolk.value.dispose())
  return {
    prop: prop({}),
    railing: Object.assign(prop({ RAILING: '' }), { transparent: true }),
    /** All the rest of a balcony, or a mirador: nothing to see through, and closed boxes every one. */
    balcony: Object.assign(prop({ RAILING: '', SOLID: '' }), { side: THREE.FrontSide }),
    /** Its sheet of paint is drawn with the fleet (`vehicles.ts`). */
    car: make(VEHICLE_VERTEX, VEHICLE_FRAGMENT, { uniforms: { uSheet: { value: null } } }),
    leaf: make(LEAF_VERTEX, LEAF_FRAGMENT, { side: THREE.DoubleSide }),
    bulb: make(BULB_VERTEX, BULB_FRAGMENT, {
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }),
    /** The houses: `distantWall` for the streets too far off to tell what hangs from a front (`scenery.ts` shares them out). */
    farWall, distantWall,
    roof: make(ROOF_VERTEX, ROOF_FRAGMENT),
    rooftop: rooftopMaterial({ ...shared }),
    ground: make(GROUND_VERTEX, GROUND_FRAGMENT),
    farGround,
    /** Paint and iron, a hair over the asphalt. */
    mark: make(GROUND_VERTEX, GROUND_FRAGMENT, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    track: make(TRACK_VERTEX, TRACK_FRAGMENT, {
      uniforms: { uFaded: { value: lite ? new THREE.Vector2(200, 330) : new THREE.Vector2(180, 480) } },
      side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    }),
    water: make(BANK_VERTEX, WATER_FRAGMENT, { side: THREE.DoubleSide }),
    monument, monumentFar, lace: laced({}), laceFar: laced({ DISTANT: '' }),
    /** Whether what is for close by can be used (`ground`, `monument`, `lace`): a phone's city never does. */
    beside: { ready: false },
    /** Whether what only spares work can be used (`distantWall`, `monumentFar`), and who waits for it. */
    sparing: new Sparing(),
    sky: make(SKY_VERTEX, SKY_FRAGMENT, {
      uniforms: { uInverse: { value: new THREE.Matrix4() } }, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    }),
    snow: (box: THREE.Vector3) => make(SNOW_VERTEX, SNOW_FRAGMENT, {
      uniforms: { uBox: { value: box }, uDrift: { value: new THREE.Vector3(0.55, -1.25, 0.3) } },
      transparent: true, depthWrite: false,
    }),
  }
}
export type Materials = ReturnType<typeof createMaterials>
