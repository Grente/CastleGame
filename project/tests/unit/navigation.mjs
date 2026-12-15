import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { walkSpace } from '../../src/castle/interior.js'
import { howl } from '../../src/story/errands.js'
import { regions, inLake } from '../../src/world/regions.js'
import { cottageBlocks, lambs } from '../../src/world/maps/pasture.js'

// Only the foliage textures need a canvas at import time.
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) }
const { journey } = await import('../../src/core/journey.js')
const { cameras } = await import('../../src/core/camera.js')
const { hgt } = await import('../../src/world/land.js')
delete globalThis.document
globalThis.matchMedia = () => ({ matches: false })

const checkpoint = 'meadow.fourLetters.v1'
const store = new Map()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value)
}, configurable: true })
function load() {
  const rooms = Object.fromEntries(['hall', 'corridor', 'bed', 'bridge'].map(zone => [zone, walkSpace(zone)]))
  return journey(rooms, () => {}, new PerspectiveCamera())
}

const opening = load()
const start = opening.lens.position
assert.ok(hgt(start.x, start.z) < opening.c.y - 5, 'Start in the valley below the castle')
assert.ok(Math.abs(start.z-opening.c.z-48)<.01, 'Start a little farther up the village trail')
assert.ok(lambs.length && cottageBlocks.length)
for (const [x,z] of lambs) {
  assert.ok(Math.hypot(x-start.x,z-start.z)>=12, 'Keep grazing sheep away from the starting point')
}
for (const [x, z] of [...lambs, ...cottageBlocks]) {
  assert.ok(hgt(x, z) < opening.c.y - 5, `Pasture above the valley at ${x}, ${z}`)
}
console.log('PASS downhill start and pasture layout')

localStorage.setItem(checkpoint, JSON.stringify({
  step: 7, mask: 15, post: 3, bound: true, ribbon: true, zone: 'out', region: 0
}))
const g = load()
const eye = g.lens.position
const position = () => [g.c.x, g.c.z, g.c.face]
function tick(frames, forward = 0, side = 0) {
  for (let frame = 0; frame < frames; frame++) g.tick(1 / 30, [side, forward, false])
}
function use(id) {
  assert.equal(g.nearby()?.id, id, g.area.name + ' / ' + g.zone + ' / ' + id)
  g.use()
  tick(69)
}
function enter() {
  const [x, z] = g.world(1.42, 3.69)
  eye.set(x, 3.3, z)
  use('door')
  assert.equal(g.zone, 'hall')
}
function exit(index) {
  eye.set(-1.35, 1.55, 4.99)
  g.dest = index
  use('exit')
  assert.equal(g.region, index)
  assert.equal(g.zone, 'out')
  assert.equal(g.park, 1)
}
function markAll() {
  for (const [i, site] of g.area.sites.entries()) {
    eye.set(site.x, 1.6, site.z - 4.64)
    use('site')
    assert.equal(g.marks[i], true, site.name)
  }
  assert.ok(g.marks.every(Boolean))
}
function checkShore(x, z) {
  eye.set(x, 1, z)
  g.angle = 0
  assert.equal(inLake(g.region, x, z), false)
  tick(90, 1)
  assert.ok(eye.z > z && eye.z < z + 11, 'Walking must stop at the shore')
  assert.equal(inLake(g.region, eye.x, eye.z), false)
}

function checkMotion(speed) {
  // Test in local axes, including when a drag has rotated the viewing direction.
  const anchor = g.driving ? g.c : eye
  const yaw = g.angle
  const matches = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-6, value + ' vs ' + expected)
  for (const [side, forward] of [[-1, 0], [0, -1], [-1, -1], [1, -1], [.3, .4]]) {
    const { x, z } = anchor
    const step = speed / 30 / Math.max(1, Math.hypot(side, forward))
    g.tick(1 / 30, [side, forward, false])
    assert.equal(g.angle, yaw)
    matches((anchor.x - x) * Math.cos(yaw) - (anchor.z - z) * Math.sin(yaw), side * step)
    matches((anchor.x - x) * Math.sin(yaw) + (anchor.z - z) * Math.cos(yaw), forward * step)
    g.tick(1 / 30, [-side, -forward, false])
    matches(anchor.x, x)
    matches(anchor.z, z)
    if (g.driving) matches(g.c.face, yaw)
  }
}

assert.ok(g.story.canTravel)
eye.set(0, 1.55, 15)
checkMotion(3.94)
g.look(.71)
checkMotion(3.94)
const parked = []
for (const i of regions.keys()) {
  if (i > 0) {
    enter()
    exit(i)
  }
  assert.deepEqual(g.marks, [false, false, false])
  markAll()
  if (g.area.lake) {
    const lake = g.area.lake
    checkShore(lake.x, lake.z - lake.rz - 3)
  }
  if (i === 3) checkShore(0, 20)

  const start = position()
  g.pilot()
  if (i === 2 || i === 3) {
    assert.equal(g.driving, false)
    g.parkAction()
    tick(110, -1)
    assert.equal(g.park, 1)
    assert.deepEqual(position(), start)
  } else {
    assert.ok(g.driving)
    tick(30)
    checkMotion(5.42)
    // Distinct travel distances catch accidentally shared parking coordinates.
    tick(110 + i * 5, -1)
    assert.ok(g.c.z < -10, g.area.name)
    g.parkAction()
    tick(60)
    assert.equal(g.driving, false)
    assert.equal(g.park, 1)
  }
  parked.push(position())
}
for (const i of regions.keys()) {
  enter()
  exit(i)
  assert.deepEqual(position(), parked[i])
  assert.ok(g.marks.every(Boolean))
}
assert.equal(store.size, regions.length + 1)
console.log('PASS travel stamps, parking in two regions, fixed houses in town and harbor, lake and harbor shores')

// Either fixed home returns to the previous grassland parking spot before E is pressed.
enter()
assert.deepEqual(g.rooms.hall.points.filter(p => p.upstairs).map(p => p.id), ['stairs'])
assert.deepEqual(g.rooms.corridor.points.map(p => p.id).sort(), ['bedroom', 'bridge', 'down'])
for (const i of [2, 3]) {
  exit(i)
  g.angle = 0
  tick(25, -1)
  assert.ok(eye.z >= 3.37, 'The house stops walking at the red door')
  use('door')
  // One upstairs threshold leads to a separate corridor in both fixed homes.
  tick(40, 0, 1)
  assert.equal(g.nearby(), null)
  g.use()
  assert.equal(g.trans, null)
  tick(13, 0, 1)
  tick(65, -1)
  assert.equal(g.nearby(), null, 'The door stays out of reach until the top step')
  tick(24, -1)
  assert.ok(eye.y > 3.4)
  use('stairs')
  assert.equal(g.zone, 'corridor')
  assert.equal(g.region, i)
  assert.equal(JSON.parse(store.get(checkpoint)).zone, 'corridor')
  const resumed = load()
  assert.equal(resumed.zone, 'corridor')
  assert.equal(resumed.region, i)
  assert.deepEqual(resumed.lens.position.toArray(), eye.toArray())
  tick(19, 0, 1)
  tick(35, -1)
  assert.equal(g.nearby(), null, 'No prompts halfway along the corridor')
  tick(38, -1)
  use('bridge')
  assert.equal(g.zone, 'bridge')
  assert.equal(g.region, i)
  checkMotion(2.08)
  tick(25, -1)
  assert.equal(g.region, 0)
  assert.equal(g.dest, 0)
  assert.equal(g.park, 1)
  assert.equal(g.driving, false)
  assert.deepEqual(position(), parked[0])
  assert.equal(JSON.parse(store.get(checkpoint)).region, 0)
  if (i === 2) {
    tick(35, 1)
    use('salon')
    assert.equal(g.zone, 'corridor')
    assert.equal(g.nearby()?.id, 'bridge')
    assert.ok(eye.x > 0)
    // The old bedroom threshold by the window is now a seat, not another door.
    tick(38, 0, 1)
    assert.equal(g.nearby(), null)
    tick(38, -1)
    use('bedroom')
    assert.equal(g.zone, 'bed')
    assert.equal(load().zone, 'bed')
    tick(12, 1)
    use('back')
    assert.equal(g.zone, 'corridor')
    assert.equal(g.nearby()?.id, 'bedroom')
    assert.ok(eye.x < -1 && Math.abs(eye.z) < .1, 'The bedroom opens from the left wall')
    assert.ok(Math.sin(g.angle) < -.99, 'Exiting the bedroom faces the opposite bookcase')
    assert.equal(JSON.parse(store.get(checkpoint)).zone, 'corridor')
    tick(21, -1)
    tick(38, 0, 1)
    use('down')
    assert.equal(g.zone, 'hall')
    assert.equal(g.nearby()?.id, 'stairs')
    assert.ok(eye.y > 3.4, 'Leaving the corridor returns to the upper landing')
    const hall = g.rooms.hall
    const [left] = hall.move(eye.x, eye.z, -2, 0)
    const above = hall.move(left, eye.z, 0, 3)
    const below = hall.move(left, 0, 0, -3)
    assert.ok(hall.floor(...above) > 1.9, 'The railing prevents falling off the landing')
    assert.equal(hall.floor(...below), 0, 'Only the staircase may lead up onto the landing')
    tick(68, -1)
    assert.ok(eye.z > 2 && Math.abs(eye.y - 1.55) < .05, 'The stairs lead back down to the hall')
  }
}
console.log('PASS upstairs corridor, saved room, both doorways, return stairs and ground-floor clearance')
use('drive')
assert.ok(g.driving && g.cockpit)
checkMotion(5.42)
g.look(-Math.PI / 4)
tick(100)
checkMotion(5.42)
console.log('PASS camera-relative strafing, diagonal speed, analog input and drag steering')
g.pilot()
tick(40)
assert.equal(g.zone, 'bridge')
assert.equal(g.driving, false)

const restored = load()
assert.equal(restored.zone, 'bridge')
assert.equal(restored.region, 0)
for (const i of regions.keys()) {
  restored.region = i
  assert.deepEqual(restored.marks, [true, true, true])
}
console.log('PASS town and harbor helms return to grass, manual boarding, saved stamps and area')

const room = g.rooms.hall
const blocked = room.move(-1, 3.74, 0, -9)
assert.deepEqual(blocked, [-1, 1.77])
const [x, z] = room.move(...blocked, 2.12, -.91)
assert.ok(x > .5 && z < 1.77)
console.log('PASS table collision and diagonal slide')

const corridor = g.rooms.corridor
const [, seat] = corridor.move(-1.32, 0, 0, -5)
const [east] = corridor.move(0, 0, 4, 0)
assert.ok(seat > corridor.walls[2] && seat < -2, 'The window seat stops movement before the glass')
assert.ok(east < corridor.walls[1] && east > 0, 'The bookcase blocks the wall across from the bedroom')

// Load active quests from the corridor, including both sides of the ribbon pickup.
for (const [step, post, ribbon, target] of [
  [1, 0, false, 'down'], [3, 1, false, 'bridge'], [3, 3, false, 'down'],
  [5, 3, false, 'bedroom'], [6, 3, false, 'bedroom'], [6, 3, true, 'bridge'],
  [7, 3, true, 'down']
]) {
  localStorage.setItem(checkpoint, JSON.stringify({
    zone: 'corridor', region: 0, step, post, ribbon, mask: step >= 4 ? 15 : 0
  }))
  const resumed = load()
  assert.equal(resumed.zone, 'corridor')
  assert.equal(resumed.story.goal()?.id, target, 'Corridor target at step ' + step)
}
console.log('PASS saved corridor objectives before and after taking the ribbon')

// The player and the camera must clear Howl, without blocking the stove
// or offering a conversation through the stair railing above him.
for (const homecoming of [0, 3]) {
  localStorage.setItem(checkpoint, JSON.stringify({
    zone: 'hall', step: 7, mask: 15, homecoming
  }))
  const game = load()
  const [x, z] = game.rooms.hall.move(howl.x, 2, 0, -2.8)
  if (!homecoming) {
    assert.ok(z < howl.z)
    continue
  }
  assert.ok(z > howl.z)
  game.lens.position.set(x, 1.55, z)
  assert.equal(game.nearby()?.id, 'howl')
  game.lens.position.set(1, 1.55, -1.35)
  assert.equal(game.nearby()?.id, 'fire')
  game.lens.position.set(4.21, 3.25, -1.2)
  assert.notEqual(game.nearby()?.id, 'howl')
  // Looking back from the stove used to put the camera inside the raised sleeve.
  game.lens.position.set(1.2, 1.55, -.38)
  game.angle = Math.PI / 2
  game.pitch = -.18
  const cam = new PerspectiveCamera(54, 1.6, .039, 330)
  cameras(game, cam, null).tick(1 / 30, 0)
  assert.ok(cam.position.x < howl.x - .5, 'Camera clears the moving elbow')
}
console.log('PASS Howl occupies the hall only after the promise, with separate stair and stove interactions')
