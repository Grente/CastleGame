import assert from 'node:assert/strict'
import { LIMIT, regions, inLake } from '../../src/world/regions.js'
import { blocks } from '../../src/world/paths.js'
import { townProps } from '../../src/world/maps/oldtown.js'

// Flood from the door in 0.5 m steps with the same obstacles as journey.passable.
// Adjacent regions may share coordinates but must never share their visitors.
function passable(index, x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > LIMIT) return false
  const pier = index === 1 && x >= 1.62 && x <= 4.38 && z >= 21 && z <= 36
  if (!pier && inLake(index, x, z, .28)) return false
  if (index === 2 || index === 3) {
    if (Math.abs(x + 3) < 3.78 && z > -3.18 && z < 3.37) return false
  }
  if (index === 2 && townProps.some(([cx, cz, w, h]) => Math.abs(x - cx) < w && Math.abs(z - cz) < h)) return false
  return !blocks[index].some(([cx, cz, w, h]) => Math.abs(x - cx) < w + .13 && Math.abs(z - cz) < h + .13)
}

for (const [index, region] of regions.entries()) {
  const queue = [[-1.5, 4.5]]
  const seen = new Set()
  const distances = region.sites.map(() => Infinity)
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head]
    region.sites.forEach((site, i) => {
      distances[i] = Math.min(distances[i], Math.hypot(site.x - x, site.z - z))
    })
    if (distances.every((d, i) => d < (region.sites[i].radius ?? 6.9) - .25)) break
    for (const [a, b] of [[x + .5, z], [x - .5, z], [x, z + .5], [x, z - .5]]) {
      const key = a * (LIMIT * 4 + 1) + b
      if (seen.has(key)) continue
      seen.add(key)
      if (passable(index, a, b)) queue.push([a, b])
    }
  }
  region.sites.forEach((site, i) => {
    assert.ok(distances[i] < (site.radius ?? 6.9), region.name + '无法到达' + site.name)
  })
  console.log('PASS', region.name, region.sites.map(site => site.name).join('、'))
}
