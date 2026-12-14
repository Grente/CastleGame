// Render contact sheets from existing screenshots without starting the game.
const { launchBrowser } = require('./browser.cjs')
const fs = require('node:fs')
const path = require('node:path')
const { screenshots, previews } = require('./paths.cjs')

const sheets = [
  ['三章实测', '三章实景', ['06b-驾车送信', '06c-邮差', '11a-拼合回信', '16-战争结束']],
  ['四地奇遇', '四地奇遇', ['04-七星之夜', '06-湖上的翅膀', '08-趁热送达', '09-无人当班的船']],
  ['进出门实测', '船舵与草坡', ['04-回看红门小屋', '09-掌舵前', '09a-走近船舵自动返回草坡', '09b-按E掌舵'], 912, 540],
  ['进出门实测', '红门内外', ['04-回看红门小屋', '02-推门看老城', '05-小屋进门', '08-推门看船舵'], 912, 540],
  ['四色门实测', '四地实景', ['42-坡下羊群', '43-繁花湖畔', '43-钟楼老城', '43-蒸汽港湾']]
]

async function render(browser, source, name, tiles, width = 840, height = 490) {
  const files = tiles.map(tile => path.join(screenshots, source, '桌面', tile + '.jpg'))
  const missing = files.filter(file => !fs.existsSync(file))
  if (missing.length) {
    console.warn('缺少截图，跳过「' + name + '」', missing)
    return false
  }
  const images = files.map(file =>
    '<img width="' + width + '" height="' + height + '" src="data:image/jpeg;base64,' +
    fs.readFileSync(file).toString('base64') + '">'
  )
  const page = await browser.newPage({
    viewport: { width: width * 2 + 4, height: height * 2 + 4 }, offline: true
  })
  await page.setContent('<body style="margin:0;background:#fff7e4;display:grid;grid-template-columns:1fr 1fr;gap:4px">' + images.join('') + '</body>')
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())))
  const output = path.join(previews, name + '.jpg')
  await page.screenshot({ path: output, quality: 95 })
  await page.close()
  console.log(output)
  return true
}

async function main() {
  fs.mkdirSync(previews, { recursive: true })
  const browser = await launchBrowser({ webgl: false })
  try {
    let count = 0
    for (const sheet of sheets) if (await render(browser, ...sheet)) count++
    if (!count) throw new Error('没有完整的桌面截图可供拼图')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
