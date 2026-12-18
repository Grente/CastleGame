const esbuild = require('esbuild')
const { createHash } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const { src, gameFile } = require('./paths.cjs')
const three = path.dirname(require.resolve('three'))
const read = file => fs.readFileSync(file, 'utf8')
const cover = shape => 'data:image/webp;base64,' + fs.readFileSync(path.join(src, 'ui', 'welcome-' + shape + '.webp'), 'base64')

// Let Node read the files directly. esbuild's default resolver walks parent
// directories that are not necessarily readable in the Windows sandbox.
const localModules = {
  name: 'resolve-local-modules',
  setup(build) {
    build.onResolve({ filter: /.*/ }, ({ path: name, importer }) => {
      const file = name === 'three'
        ? path.join(three, 'three.module.js')
        : name.startsWith('.') || path.isAbsolute(name)
          ? path.resolve(importer ? path.dirname(importer) : src, name)
          : require.resolve(name)
      return { path: file, namespace: 'app' }
    })
    build.onLoad({ filter: /\.(mp3|bin|webp)$/, namespace: 'app' }, ({ path: file }) => ({
      contents: fs.readFileSync(file),
      loader: file.endsWith('.webp') ? 'dataurl' : 'binary'
    }))
    build.onLoad({ filter: /.*/, namespace: 'app' }, ({ path: file }) => ({
      contents: read(file),
      loader: 'js'
    }))
  }
}

async function buildGame() {
  const result = await esbuild.build({
    entryPoints: [path.join(src, 'welcome.js')],
    bundle: true,
    plugins: [localModules],
    minify: true,
    write: false,
    legalComments: 'none',
    target: 'es2020',
    charset: 'utf8'
  })
  const template = read(path.join(src, 'frame.html'))
  for (const slot of ['/*app*/', '/*welcome*/', '<!--license-->', '__GAME_VERSION__', '__COVER_WIDE__', '__COVER_TALL__']) {
    if (template.split(slot).length !== 2) throw new Error('Expected one template slot ' + slot)
  }
  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const license = read(path.join(three, '..', 'LICENSE'))
  const page = template.replace('/*app*/', () => js)
    .replace('/*welcome*/', () => read(path.join(src, 'ui', 'welcome.css')))
    .replace('__COVER_WIDE__', () => cover('wide'))
    .replace('__COVER_TALL__', () => cover('tall'))
    .replace('<!--license-->', () => '<!-- Three.js\n' + license + '\n' + read(path.join(src, 'audio', 'credits.txt')) + '-->')
  // The same release should have the same ID on Windows and Linux.
  const version = createHash('sha256').update(page.replace(/\r\n/g, '\n')).digest('hex').slice(0, 8)
  const html = page.replace('__GAME_VERSION__', version)

  if (!fs.existsSync(gameFile) || read(gameFile) !== html) fs.writeFileSync(gameFile, html)
  console.log('Built ' + gameFile + ' (' + Buffer.byteLength(html) + ' bytes, version ' + version + ')')
}

buildGame().catch(error => {
  console.error(error)
  process.exitCode = 1
})
