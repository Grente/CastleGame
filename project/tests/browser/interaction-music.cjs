const assert = require('node:assert/strict')
const { launchBrowser } = require('../../scripts/browser.cjs')
const { gameUrl } = require('../../scripts/paths.cjs')

async function check(browser) {
  const page = await browser.newPage({ viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, offline: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    // Mix the signals sent to the destination, after the game's gain controls.
    window.lastSound = 0
    const meters = new Map()
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        if (!meters.has(this.context)) {
          const meter = this.context.createAnalyser()
          meter.fftSize = 8192
          meters.set(this.context, meter)
        }
        connect.call(this, meters.get(this.context))
      }
      return connect.call(this, target, ...args)
    }
    const samples = new Float32Array(8192)
    setInterval(() => {
      for (const meter of meters.values()) {
        meter.getFloatTimeDomainData(samples)
        if (samples.some(v => Math.abs(v) > .002)) window.lastSound = performance.now()
      }
    }, 32)
  })
  const press = key => page.keyboard.press(key)
  const tap = selector => page.tap(selector)
  const pressed = id => page.getAttribute(id, 'aria-pressed')
  const tick = seconds => page.evaluate(s => { window.advance(s, false); return window.inspect() }, seconds)
  const walk = async seconds => {
    await page.keyboard.down('w')
    const state = await tick(seconds)
    await page.keyboard.up('w')
    return state.near
  }
  const hear = async action => {
    // Web Audio runs on wall time even when the game uses its proof clock.
    const since = await page.evaluate(() => performance.now())
    await page.waitForFunction(t => performance.now() - Math.max(window.lastSound, t) > 350, since, {timeout: 6000})
    const start = await page.evaluate(() => performance.now())
    await action()
    await page.waitForFunction(t => window.lastSound > t, start, {timeout: 4000})
  }
  await page.goto(gameUrl + '#proof')
  assert.equal(await pressed('#music'), 'false')
  const first = await tick(0)
  assert.equal(first.near, undefined)
  await press('e')
  assert.equal(await walk((first.origin[2] - first.castle.z - 7) / 3.94), 'land')
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => window.lastSound), 0, 'Empty interactions and walking stay quiet')
  await hear(() => press('e'))
  assert.equal((await tick(1.31)).park, 1)
  assert.equal(await walk(1.16), 'door')
  await hear(() => page.touchscreen.tap(187, 367))
  assert.equal((await tick(2)).where, 'hall')
  await tap('#settingsKey')
  assert.equal(await pressed('#cueSetting'), 'true')
  await tap('#cueSetting')
  assert.equal(await pressed('#cueSetting'), 'false')
  await page.reload()
  assert.equal(await walk(2.45), 'wood')
  for (const next of ['ignite', 'fire']) {
    await press('e')
    await press('Escape')
    assert.equal((await tick(1.1)).near, next)
  }
  await page.waitForTimeout(400)
  assert.equal(await page.evaluate(() => window.lastSound), 0, 'Muted cues stay silent after reload')
  await hear(() => tap('#music'))
  await tap('#music')
  await tap('#settingsKey')
  assert.equal(await pressed('#cueSetting'), 'false')
  await tap('#cueSetting')
  assert.equal(await pressed('#music'), 'false')
  await tap('#settingsClose')
  await press('e')
  await tap('#feed')
  await hear(() => tap('#log'))
  assert.equal((await tick(.1)).meal, 'log')
  assert.deepEqual(errors, [])
  console.log('PASS offline interaction music, keyboard and touch, saved cue mute, independent background playback')
}

;(async () => {
  const browser = await launchBrowser()
  try { await check(browser) } finally { await browser.close() }
})()
