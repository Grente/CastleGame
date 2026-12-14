// Playwright tools only. The shipped HTML never loads this module.
const fs = require('node:fs')
const { chromium } = require('playwright')
const { logs } = require('./paths.cjs')

async function launchBrowser({ webgl = true } = {}) {
  // On Windows GPU processes write debug.log to their inherited working
  // directory, even when the main Chromium process uses --log-file.
  fs.mkdirSync(logs, { recursive: true })
  const cwd = process.cwd()
  try {
    process.chdir(logs)
    return await chromium.launch({ args: webgl ? ['--enable-unsafe-swiftshader'] : [] })
  } finally {
    process.chdir(cwd)
  }
}

module.exports = { launchBrowser }
