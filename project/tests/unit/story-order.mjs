import assert from 'node:assert/strict'
import { stop, desk, fallingStar, howl } from '../../src/story/errands.js'
import { chapterStart, storyKey } from '../../src/story/progress.js'

// The world module initializes foliage canvas textures on import.
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) }
const { story, lamps } = await import('../../src/story/story.js')
delete globalThis.document

const saves = new Map()
Object.defineProperty(globalThis, 'localStorage', { value: {
  getItem: key => saves.get(key) ?? null,
  setItem: (key, value) => saves.set(key, value),
  removeItem: key => saves.delete(key)
}, configurable: true })

function orders(ids) {
  if (!ids.length) return [[]]
  return ids.flatMap(id => orders(ids.filter(other => other !== id)).map(rest => [id, ...rest]))
}

const start = () => ({ zone: 'out', dest: 0, region: 0, driving: false })
const routes = orders(lamps.map((_, i) => i))
assert.equal(routes.length, 24)
for (const [trial, order] of routes.entries()) {
  saves.clear()
  const g = start()
  const load = () => (g.story = story(g, () => {}))
  let plot = load()
  function act(id) {
    assert.equal(plot.act(id), true, 'Interaction failed: ' + id)
    plot.advance(true)
  }

  // Lighting the cold hearth permits driving. Only delivering the letter unlocks the dial.
  assert.equal(plot.act('ignite'), false)
  if (trial % 2) act('crow')
  g.zone = 'hall'
  plot.arrive()
  act('wood')
  assert.equal(plot.warm, false)
  act('ignite')
  assert.equal(plot.warm, true)
  assert.equal(plot.canTravel, false)
  plot = load()
  assert.equal(plot.s.post, 0)
  act('letter')
  plot = load()
  assert.equal(plot.s.post, 1)
  g.zone = 'out'
  g.c = { x: stop.x, z: stop.z }
  assert.equal(plot.atPost(), false)
  g.driving = true
  g.region = 2
  assert.equal(plot.atPost(), false)
  g.region = 0
  g.c.z = stop.z + stop.r + 1
  assert.equal(plot.atPost(), false)
  g.c.z = stop.z
  assert.ok(plot.atPost())
  plot.deliveredToStop()
  g.driving = false
  plot = load()
  assert.equal(plot.s.post, 2)
  assert.equal(plot.canTravel, false)
  act('mail')
  assert.equal(plot.canTravel, true)

  for (const [j, region] of order.entries()) {
    g.dest = g.region = region
    plot.arrive()
    const lamp = lamps[region]
    assert.equal(plot.nearby(lamp.x, lamp.z).id, 'lamp')
    act('lamp')
    assert.equal(plot.act('lamp'), false)
    plot = load()
    assert.equal(plot.count, j + 1)
    assert.equal(plot.chapter, 1)
    assert.equal(plot.act('bell'), false)
    assert.equal(plot.act('heart'), false)
  }

  g.zone = 'hall'
  assert.equal(plot.act('heart'), false)
  act('assemble')
  assert.equal(plot.chapter, 2)
  act('heart')
  g.zone = 'bed'
  act('restore')
  plot = load()
  assert.equal(plot.s.ribbon, false)
  assert.equal(plot.act('bell'), false)
  act('ribbon')
  g.zone = 'bridge'
  assert.equal(chapterStart(plot.s, 3), null)
  act('bell')
  plot = load()
  assert.ok(plot.peace && plot.warm && !plot.finished)
  assert.equal(plot.s.mask, 15)
  assert.equal(plot.completed, 3)
  assert.equal(plot.chapter, 3)
  assert.equal(plot.trail(), 12)

  // The ring, star and promise must survive separate visits to the hall and lake.
  g.zone = 'hall'
  assert.equal(plot.act('promise'), false)
  assert.equal(plot.act('howl'), false)
  assert.equal(plot.nearby(desk.x, desk.z)?.id, 'ring')
  act('ring')
  plot = load()
  assert.equal(plot.s.homecoming, 1)
  assert.equal(plot.act('ring'), false)
  g.zone = 'out'
  for (const region of [0, 2, 3]) {
    g.region = region
    assert.notEqual(plot.nearby(fallingStar.x, fallingStar.z)?.id, 'star')
  }
  g.dest = g.region = 1
  g.driving = true
  assert.equal(plot.nearby(fallingStar.x, fallingStar.z), null)
  g.driving = false
  assert.equal(plot.nearby(fallingStar.x, fallingStar.z)?.id, 'star')
  act('star')
  plot = load()
  assert.equal(plot.s.homecoming, 2)
  assert.equal(plot.act('star'), false)
  g.zone = 'hall'
  assert.equal(plot.nearby(1, -1.35)?.id, 'promise')
  assert.equal(plot.act('howl'), false)
  act('promise')
  plot = load()
  assert.ok(plot.finished && plot.peace && plot.canTravel)
  assert.equal(plot.s.homecoming, 3)
  assert.equal(plot.completed, 4)
  assert.equal(plot.trail(), 15)
  assert.equal(plot.goal(), null)
  assert.equal(plot.act('promise'), false)
  assert.equal(plot.nearby(howl.x, howl.z)?.id, 'howl')
  act('howl')
  act('howl')
  assert.equal(load().completed, 4)
}
console.log('PASS', routes.length, 'lamp orders, four chapters, reloads, peace and Howl at home')

// Saves from the initial story release lack post, bound and ribbon fields.
for (const step of [1, 2, 3, 4, 5, 6, 7]) {
  const mask = step >= 4 ? 15 : step === 3 ? 2 : 0
  localStorage.setItem(storyKey, JSON.stringify({ step, mask, region: 0, zone: 'out' }))
  const plot = story(start(), () => {})
  assert.equal(plot.canTravel, step >= 3)
  assert.equal(plot.completed, step === 7 ? 3 : step >= 4 ? 2 : step === 3 ? 1 : 0)
  assert.equal(plot.s.ribbon, step >= 6)
  assert.equal(plot.s.homecoming, 0)
  if (step === 7) {
    assert.equal(plot.chapter, 3)
    assert.equal(plot.finished, false)
    assert.equal(chapterStart(plot.s, 3).zone, 'hall')
  }
}
console.log('PASS legacy saves at each chapter checkpoint')
