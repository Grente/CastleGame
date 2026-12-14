// Resolve paths from this file so npm --prefix and direct node calls agree.
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const project = path.resolve(__dirname, '..')
const root = path.dirname(project)
const gameFile = path.join(root, 'HowlsCastle.html')
const artifacts = path.join(root, 'test')

module.exports = {
  src: path.join(project, 'src'),
  gameFile,
  gameUrl: pathToFileURL(gameFile).href,
  screenshots: path.join(artifacts, 'screenshots'),
  previews: path.join(artifacts, 'previews'),
  logs: path.join(artifacts, 'logs')
}
