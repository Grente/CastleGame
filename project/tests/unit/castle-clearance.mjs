import assert from 'node:assert/strict'
import { Box3, Group, Matrix4, Vector3 } from 'three'
import { castle } from '../../src/castle/castle.js'

// The paint textures are unused here. Exercise the real mesh batches, joints
// and walking solver without needing a browser or a WebGL context.
const gradient = () => ({ addColorStop() {} })
const ctx = new Proxy({
  getImageData: () => ({ data: new Uint8ClampedArray(4) }),
  createRadialGradient: gradient, createLinearGradient: gradient
}, { get: (target, key) => target[key] ?? (() => {}) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const mount = new Group()
const house = castle(mount)
delete globalThis.document

const stairs = mount.getObjectByName('Folding gangway')
const leg = ['Hip', 'Knee', 'Foot'].map(name => mount.getObjectByName(name + ' 1,1'))
const deck = new Box3(new Vector3(-.08, 1.65, 1.345), new Vector3(2.92, 1.88, 4))
const cabin = new Box3(new Vector3(.23, 1.88, 1.454), new Vector3(2.61, 4.06, 2.72))
const v = new Vector3(), frame = new Matrix4(), worldToDeck = new Matrix4()

function clearance(parts, distance) {
  // Use the rocking deck as the reference frame, undoing its mesh origin offset.
  mount.updateMatrixWorld(true)
  worldToDeck.copy(stairs.parent.matrixWorld).invert()
  let closest = Infinity
  for (const part of parts) for (const mesh of part.children) {
    const vertices = mesh.geometry.attributes.position
    frame.multiplyMatrices(worldToDeck, mesh.matrixWorld)
    for (let i = 0; i < vertices.count; i++) {
      v.fromBufferAttribute(vertices, i).applyMatrix4(frame)
      v.x += 3
      closest = Math.min(closest, distance(v))
    }
  }
  assert.ok(Number.isFinite(closest) && closest > .01, 'Porch clearance ' + closest)
}

const toPorch = p => Math.min(deck.distanceToPoint(p), cabin.distanceToPoint(p))
for (const grade of [-.36, -.18, 0, .18, .36]) {
  const ground = x => grade * (x + 3)
  for (let i = 0; i < 12; i++) for (let step = 0; step < 32; step++) {
    const angle = i * Math.PI / 6, stride = step * Math.PI / 16
    house.update(stride, 0, 0, 0, stride, 1, Math.cos(angle), Math.sin(angle), ground)
    clearance(leg, toPorch)
  }
}
// The hinge meets the fascia. Check the part that actually swings under the deck.
for (let i = 0; i <= 32; i++) {
  house.update(i / 32, 0, 0, i / 32)
  clearance([stairs], p => p.z < 3.9 ? deck.min.y - p.y : 1)
}
console.log('PASS porch clearance across 1920 walking poses and 33 folding positions')
