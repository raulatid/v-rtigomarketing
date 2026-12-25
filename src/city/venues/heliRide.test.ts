import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { SNOW_VERTEX } from '../glsl'
import { type Flight, STOPS } from './flightPlan'
import { buildHeliDoor } from './heliDoor'
import { BEGINS, MISTS } from './heliGlass'
import { onHospital, PAD } from './heliPad'
import { openHelicopter } from './heliRide'
import type { Helm } from './helm'
import type { CityIndex } from '../format'
import { bench, shown } from './rideBench'

const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const city = bench(index, buildHeliDoor, openHelicopter, 'heli-ride')

describe('the helicopter', () => {
  it('is got into, goes up by itself, shows the cathedral, and lets one out where the city was', async () => {
    const { camera, ride, said, scene, snow } = city(false), plain = snow.material, { venue, go, inside } = await ride(), { flight } = inside.userData.ride as { flight: Flight }, fov = camera.fov
    let last = camera.position.clone(), quickest = 0
    go(2.8, () => { quickest = Math.max(quickest, last.distanceTo(camera.position) * 60); last = camera.position.clone() })
    expect(venue.boarding).toBe(false)
    expect(quickest).toBeLessThan(13)
    expect(said[0]).toContain('helicóptero')
    // Seated, with its nose before one.
    expect(camera.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(Math.cos(flight.heading), 0, Math.sin(flight.heading)))).toBeGreaterThan(0.95)
    let nearest = 9
    go(75, () => { const p = shown(new THREE.Vector3(0, 60, 0), camera); if (p.z < 1 && Math.hypot(flight.x, flight.z) < 260) nearest = Math.min(nearest, Math.hypot(p.x, p.y)) })
    expect(flight.y).toBeGreaterThan(60)
    expect(nearest).toBeLessThan(0.25)
    expect(said.some((one) => one.includes('catedral'))).toBe(true)
    venue.leave()
    go(1.9)
    expect(venue.left).toBe(true)
    expect(camera.fov).toBeCloseTo(fov)
    venue.dispose()
    // It is still there, flying, until nobody sees it.
    expect(scene.getObjectByName('heli-ride')).toBeDefined()
    expect(snow.material).not.toBe(plain)
  })
  it('has its two levers in the picture, on a screen that lies down and on one that stands', async () => {
    for (const [wide, high] of [[1440, 900], [390, 844], [812, 375]] as const) {
      const { camera, ride } = city(false, wide, high), { venue, go } = await ride()
      go(2.9)
      const found = new Set<string>()
      for (let x = -0.98; x < 1; x += 0.02) for (let y = -0.98; y < 0.2; y += 0.02) if (venue.grab!(x, y)) { found.add(`${Math.sign(x + 0.0001) > 0 ? 'right' : 'left'}`); venue.release() }
      expect([wide, [...found].sort()]).toEqual([wide, ['left', 'right']])
      expect(camera.fov).toBeCloseTo(wide < high ? 78 : 62)
    }
  })
  it('goes where the hand takes it, and back to its round when it is left', async () => {
    const { ride } = city(false), { venue, go, inside } = await ride(), { flight, helm } = inside.userData.ride as { flight: Flight; helm: Helm }
    go(16)
    const { heading } = flight
    expect(venue.key!('ArrowRight')).toBe(true)
    go(2)
    venue.loose!('ArrowRight')
    expect(helm.alone).toBe(false)
    expect(Math.sin(flight.heading - heading)).toBeGreaterThan(0.3)
    const { y } = flight
    venue.key!(' ')
    go(4)
    venue.loose!(' ')
    expect(flight.y).toBeGreaterThan(y + 12)
    go(14)
    expect(helm.alone).toBe(true)
  })
  it('stands in the air for whoever asked for no motion, and goes from place to place', async () => {
    const { camera, ride, said } = city(true), { venue, go } = await ride()
    go(1)
    const at = camera.position.clone()
    go(3)
    expect(at.distanceTo(camera.position)).toBeLessThan(1e-6)
    venue.go(1)
    go(1)
    expect(at.distanceTo(camera.position)).toBeGreaterThan(100)
    expect(said.length).toBe(2)
  })
  it('shows what each place is for beside the panel, not behind it', async () => {
    const { camera, ride } = city(true), { venue, go } = await ride()
    for (const { see } of STOPS) {
      go(1)
      camera.updateMatrixWorld()
      const at = new THREE.Vector3(...see).project(camera)
      expect(at.x).toBeGreaterThan(0.25)
      expect(at.x).toBeLessThan(0.7)
      expect(Math.abs(at.y)).toBeLessThan(0.95)
      expect(at.z).toBeLessThan(1)
      venue.go(1)
    }
  })
  it('is pressed on its platform and all over its hospital, and nowhere else', () => {
    const { camera, outside } = city(false), at = (x: number, y: number, z: number): boolean => { const p = shown(new THREE.Vector3(x, y, z), camera); return outside.door.under(p.x, p.y, camera, 900, false) }
    camera.position.set(560, 170, 420)
    camera.lookAt(690, 20, 200)
    camera.updateMatrixWorld()
    expect(at(PAD.x, PAD.y + 1, PAD.z)).toBe(true)
    expect(at(650, 20, 221)).toBe(true)
    expect(at(600, 0, 260)).toBe(false)
    expect(onHospital(735, 150)).toBe(true)
    expect(onHospital(690, 160)).toBe(false)
  })
  it('keeps the snow out as long as the snow is written as it was', () => { for (const piece of [BEGINS, MISTS]) expect(SNOW_VERTEX.split(piece).length).toBe(2) })
})
