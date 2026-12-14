const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { launchBrowser } = require('../../scripts/browser.cjs')
const { gameUrl, screenshots } = require('../../scripts/paths.cjs')

async function check(browser, phone) {
  const viewport = phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }
  const page = await browser.newPage({ viewport, hasTouch: phone, isMobile: phone, offline: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (!request.url().startsWith('file:')) errors.push(request.url()) })
  await page.addInitScript(() => {
    // Confirm the embedded piano decodes and starts without network access.
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer) window.pianoStarted = true
      return start.apply(this, args)
    }
    if (localStorage.getItem('otherGame')) return
    localStorage.setItem('otherGame', 'untouched')
    localStorage.setItem('meadow.fourLetters.v1', JSON.stringify({
      zone: 'out', region: 3, step: 7, mask: 15, post: 3, bound: true, ribbon: true, stars: 127, secrets: 15
    }))
    for (const suffix of ['1','map.1','map.2','map.3']) {
      localStorage.setItem('meadow.stamps.' + suffix, '[true,false,true]')
    }
  })
  const press = k => page.keyboard.press(k)
  const click = id => page.locator(id)[phone ? 'tap' : 'click']()
  const state = () => page.evaluate(() => window.inspect())
  const open = () => phone ? click('#settingsKey') : press('Escape')
  const back = () => phone ? click('#settingsClose') : press('Escape')
  const tick = s => page.evaluate(t => window.advance(t), s)
  const confirm = async () => {
    await Promise.all([page.waitForEvent('load'), click('#confirmProgress')])
    await page.waitForFunction(() => window.ready)
    return state()
  }
  const dir = path.join(screenshots, '设置', phone ? '手机竖屏' : '桌面')
  fs.mkdirSync(dir, { recursive: true })
  await page.goto(gameUrl + '#proof')
  await press('j')
  assert.equal(await page.locator('#questPage nav button:visible').count(), 3)
  assert.match(await page.locator('#questPage').innerText(), /彩蛋 4\/4/)
  await press('Escape')
  assert.equal((await state()).modal, '')
  await open()
  assert.equal((await state()).modal, 'settings')
  const before = await state()
  await page.keyboard.down('w')
  await tick(1.2)
  await page.keyboard.up('w')
  assert.deepEqual((await state()).origin, before.origin)
  await click('#soundSetting')
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => window.pianoStarted)
  const selected = page.locator('#trackList [aria-pressed=true]')
  assert.equal(await selected.textContent(), '人生的旋转木马')
  await click('#trackList button:last-child')
  assert.equal(await selected.textContent(), '南风小圆舞曲')
  await click('#soundSetting')
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'false')
  await click('#trackList button:first-child')
  assert.equal(await selected.textContent(), '人生的旋转木马')
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'true')
  await click('#soundSetting')
  await click('#helpKey')
  assert.equal((await state()).modal, 'help')
  await press('Escape')
  assert.equal((await state()).modal, 'settings')
  await click('#restart')
  await back()
  assert.ok(await page.locator('#settingsHome').isVisible())
  await back()
  assert.equal((await state()).story.step, 7)
  await open()
  await click('[data-chapter="3"]')
  let a = await confirm()
  assert.equal(a.where, 'hall')
  assert.equal(a.story.step, 4)
  assert.ok(a.story.bound && !a.story.ribbon && a.story.mask === 15)
  await press('j')
  assert.equal(await page.locator('#questPage nav button:visible').count(), 2)
  assert.doesNotMatch(await page.locator('#questPage').innerText(), /彩蛋|追踪/)
  await press('Escape')
  await open()
  await page.waitForTimeout(420)
  await page.screenshot({ path: path.join(dir, '游戏设置.jpg'), quality: 92 })
  for (const index of [2, 1]) {
    const selector = '[data-chapter="' + index + '"]'
    assert.match(await page.locator(selector).innerText(), /上一章/)
    await click(selector)
    await click('#cancelProgress')
    assert.equal((await state()).story.chapter, index + 1)
    await click(selector)
    a = await confirm()
    assert.equal(a.story.chapter, index)
    assert.equal(a.story.step, index === 2 ? 3 : 0)
    assert.equal(a.story.post, index === 2 ? 3 : 0)
    assert.equal(a.story.mask, 0)
    assert.equal(a.region, 0)
    assert.equal(a.story.secrets, 15)
    assert.equal(a.story.stars, 127)
    assert.deepEqual(a.marks, [true, false, true])
    await open()
    assert.ok(await page.locator('[data-chapter="3"]').isDisabled())
  }
  await click('#restart')
  a = await confirm()
  assert.equal(a.story.step, 0)
  assert.equal(a.story.secrets, 0)
  assert.equal(a.story.stars, 0)
  assert.deepEqual(a.marks, [false, false, false])
  const keys = await page.evaluate(() => Object.keys(localStorage))
  assert.deepEqual(keys, ['otherGame'])
  assert.deepEqual(errors, [])
  console.log('PASS', viewport, 'settings, pause, chapters 3/2/1, cancel, reset, storage isolation')
  await page.close()
}

;(async () => {
  const browser = await launchBrowser()
  try {
    if (!process.argv.includes('mobile')) await check(browser, false)
    if (!process.argv.includes('desktop')) await check(browser, true)
  } finally { await browser.close() }
})()
