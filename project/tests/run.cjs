// Each test owns its Node globals or Chromium process. Run them sequentially.
const fs = require('node:fs')
const path = require('node:path')
const { spawn } = require('node:child_process')
const { logs } = require('../scripts/paths.cjs')

const suites = {
  unit: [['unit/story-order.mjs'], ['unit/check-sites.mjs'], ['unit/navigation.mjs'], ['unit/castle-clearance.mjs']],
  browser: [['browser/welcome.cjs'], ['browser/verify.cjs', '--quick']],
  welcome: [['browser/welcome.cjs']],
  audio: [['browser/interaction-music.cjs']],
  story: [['browser/story-test.cjs']],
  doors: [['browser/open-door.cjs'], ['browser/open-door.cjs', 'phone'], ['browser/movement-test.cjs']],
  secrets: [['browser/festival.cjs']],
  settings: [['browser/settings.cjs']],
  movement: [['browser/movement-test.cjs']],
  helm: [['browser/live-helm.cjs']],
  play: [['browser/play.cjs']]
}

async function run() {
  const [name, ...args] = process.argv.slice(2)
  if (!Object.hasOwn(suites, name)) throw new Error('Unknown test suite ' + name)
  fs.mkdirSync(logs, { recursive: true })
  const log = path.join(logs, name + '.log')
  fs.writeFileSync(log, new Date().toISOString() + '\n')
  console.log('Test log', log)

  for (const [file, ...defaults] of suites[name]) {
    const options = [...args, ...defaults]
    const heading = ['\n>', file, ...options].join(' ') + '\n'
    fs.appendFileSync(log, heading)
    process.stdout.write(heading)
    const child = spawn(process.execPath, [path.join(__dirname, file), ...options], { cwd: logs })
    for (const channel of ['stdout', 'stderr']) {
      child[channel].on('data', data => {
        fs.appendFileSync(log, data)
        process[channel].write(data)
      })
    }
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('close', resolve)
    })
    if (code !== 0) throw new Error(file + ' failed. See ' + log)
  }
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
