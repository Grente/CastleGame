const assert = require('node:assert/strict')
const { launchBrowser } = require('../../scripts/browser.cjs')
const { gameUrl } = require('../../scripts/paths.cjs')

const links = {
  'Source Code': 'https://github.com/Grente/CastleGame',
  'Game Prompt': 'https://github.com/Grente/CastleGame/blob/main/docs/Castle-PRD.md'
}

async function check(browser, phone) {
  const viewport = phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }
  const page = await browser.newPage({ viewport, hasTouch: phone, isMobile: phone, offline: true })
  page.setDefaultTimeout(60000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (!request.url().startsWith('file:')) errors.push(request.url()) })
  const welcome = page.locator('#welcome')
  const begin = welcome.locator('button#begin')
  const click = locator => phone ? locator.tap() : locator.click()
  async function onTitle() {
    assert.equal(await page.title(), 'Moving Castle')
    assert.match(await welcome.locator('h1').textContent(), /Moving\s*Castle/i)
    assert.ok(await begin.isVisible())
    assert.match(await begin.innerText(), /Start\s+Game/i)
    assert.doesNotMatch(await welcome.innerText(), /\p{Script=Han}/u)
    assert.ok(await page.locator('#ui').isHidden())
    assert.ok(await page.locator('#start').isHidden())
    assert.equal(await page.evaluate(() => !!window.ready), false)
  }

  await page.goto(gameUrl)
  await onTitle()
  assert.equal(await page.locator('#start b').textContent(), 'Moving Castle')
  for (const key of ['w', 'e', 'm', 'Escape']) await page.keyboard.press(key)
  await onTitle()
  for (const [label, url] of Object.entries(links)) {
    const link = welcome.locator('a').filter({ hasText: label })
    assert.equal(await link.getAttribute('href'), url)
    assert.equal(await link.getAttribute('target'), '_blank')
    // Exercise real pointer input without following either external link.
    await link.evaluate(a => a.addEventListener('click', event => event.preventDefault(), { once: true }))
    await click(link)
    await onTitle()
  }
  // Both environments must work without starting WebGL on the title screen.
  const time = phone ? 2 : 1
  const chooseTime = welcome.locator('#sunlight button').nth(time)
  await click(chooseTime)
  assert.equal(await chooseTime.getAttribute('aria-pressed'), 'true')
  assert.equal(await welcome.getAttribute('data-time'), String(time))
  const sound = welcome.locator('#menuMusic')
  await click(sound)
  assert.equal(await sound.getAttribute('aria-pressed'), 'true')
  if (phone) await click(sound)
  await onTitle()
  assert.equal(await page.locator('body > canvas').count(), 0)

  // Sample the first paint after the click, before scene construction starts.
  await begin.evaluate(button => button.addEventListener('click', () => requestAnimationFrame(() => {
    const loader = document.querySelector('#start')
    window.loadingVisible = !window.ready && loader.offsetHeight > 0 && /loading/i.test(loader.innerText) &&
      loader.getAnimations({ subtree: true }).some(a => a.animationName === 'windmill')
  }), { capture: true, once: true }))
  if (phone) await begin.tap()
  else await begin.press('Enter')
  await page.waitForFunction(() => window.ready)
  assert.equal(await page.evaluate(() => window.loadingVisible), true)
  await page.locator('#start').waitFor({ state: 'hidden' })
  assert.ok(await welcome.isHidden())
  assert.ok(await page.locator('#ui').isVisible())
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), String(!phone))
  assert.equal(await page.locator('#weather button').nth(time).getAttribute('aria-pressed'), 'true')
  await page.reload()
  await onTitle()
  assert.deepEqual(errors, [])
  console.log('PASS', viewport, 'welcome, external links, start, loader and reload offline')
  await page.close()
}

;(async () => {
  const browser = await launchBrowser()
  try {
    if (!process.argv.includes('mobile')) await check(browser, false)
    if (!process.argv.includes('desktop')) await check(browser, true)
  } finally { await browser.close() }
})()
