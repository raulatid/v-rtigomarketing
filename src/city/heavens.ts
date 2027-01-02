/** What goes on overhead: the moon and a few stars always; now and then an airliner, a storm very far away and, at Christmas, him and the fireworks of the new year. */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { buildFireworks } from './fireworks'
import { buildAirliner, buildSleigh, Sight } from './heavensFlights'
import { buildBolt, flash, hangSky } from './heavensSky'

/** Seconds of city before each thing is first seen. The fireworks before anything else, and the storm and he soon after them, one after the other: nobody should leave without them. */
const FIRST = { fireworks: 1.8, storm: 17, sleigh: 21, plane: 48 }
const between = (low: number, high: number): number => low + Math.random() * (high - low)

export function buildHeavens(host: ExtraHost): Extra {
  const group = new THREE.Group(), { moon, stars, strike } = hangSky(host)
  group.name = 'heavens'
  group.add(stars)
  // Whoever asked for no motion has the moon, the stars, and peace.
  if (host.still) return { object: group }

  const sight = new Sight(host.materials.sky.uniforms.uInverse!.value as THREE.Matrix4), way = new THREE.Vector3()
  const fireworks = host.festive ? buildFireworks(host, sight) : null, sleigh = host.festive ? buildSleigh(host, moon, sight) : null, plane = buildAirliner(host, moon, sight), bolt = buildBolt()
  group.add(...(fireworks?.objects ?? []), ...(sleigh?.objects ?? []), ...plane.objects, bolt.mesh)
  // The city's own clock: what happens inside a building does not run it, and nothing jumps on the way out.
  let clock = 0, nextShow = FIRST.fireworks, nextSleigh = FIRST.sleigh, nextPlane = FIRST.plane, nextStorm = FIRST.storm + between(0, 2.5)
  let struck = Infinity, gap = 1, second = 0, strong = 1, drawn = false, across = 0, answered = false
  return {
    object: group,
    get gaze(): number { return fireworks?.gaze ?? 0 },
    update(_seconds, elapsed, eye): void {
      clock += elapsed
      const sky = Math.max(sight.through(-1, 1, eye, way).y, sight.through(0, 1, eye, way).y, sight.through(1, 1, eye, way).y)
      stars.visible = sky > 0.01

      if (fireworks) {
        const watch = host.watch()
        if (!fireworks.up) fireworks.follow(elapsed, eye)
        // With no sky in the picture, or somebody busy, a little later.
        if (!fireworks.up && clock > nextShow && !sleigh?.up && !plane.up && (watch === 'busy' || !fireworks.launch(eye, watch === 'flight'))) nextShow = clock + 1
        // Cut short by the map, whose names are read where they burn, it is set off again soon after.
        if (fireworks.up) { fireworks.update(elapsed, watch === 'map'); nextShow = clock + (watch === 'map' ? 6 : between(55, 80)) }
      }
      // The sky is all theirs.
      const taken = !!fireworks?.up
      if (sleigh) {
        if (!sleigh.up && clock > nextSleigh && !taken) sleigh.launch(eye)
        if (sleigh.up) { sleigh.update(elapsed, eye); nextSleigh = clock + between(110, 170) }
      }
      if (!plane.up && clock > nextPlane && !taken) plane.launch(eye)
      if (plane.up) { plane.update(elapsed, eye); nextPlane = clock + between(40, 90) }

      if (clock > nextStorm && !sleigh?.up && !taken) {
        // Now and then another one answers, from the other side, when the light of the first is gone.
        const answer = answered, first = struck === Infinity
        answered = !answer && !first && Math.random() < 0.25
        nextStorm = clock + (answered ? between(2.8, 5) : between(18, 35))
        // The first one is always seen to fall.
        drawn = first || Math.random() < 0.6
        struck = 0
        gap = between(0.55, 0.9)
        second = Math.random() < 0.7 ? between(0.4, 0.9) : 0
        strong = between(0.6, 1)
        // Somewhere along what is being looked at, but not where the moon is.
        const from = answer && across < 0 ? 0.2 : -0.9, to = answer && across > 0 ? -0.2 : 0.9
        let tries = 0
        do sight.through(across = between(from, to), 0, eye, way).setY(0).normalize()
        while (way.dot(moon) > 0.975 && ++tries < 8)
        const round = Math.atan2(way.x, -way.z)
        strike.set(Math.sin(round), -Math.cos(round), 0, between(0, 50))
        if (drawn) bolt.draw(round, Math.random)
      }
      if (struck < 4) {
        struck += elapsed
        const light = struck < 4 ? flash(struck, gap, second) * strong : 0
        strike.z = light
        bolt.power.value = light * light * 1.6
        bolt.mesh.visible = drawn && light > 0.05
      }
    },
  }
}
