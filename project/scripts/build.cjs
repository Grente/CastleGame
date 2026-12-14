const esbuild = require('esbuild')
const fs = require('node:fs')
const path = require('node:path')
const { src, gameFile } = require('./paths.cjs')
const three = path.dirname(require.resolve('three'))
const read = file => fs.readFileSync(file, 'utf8')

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
    build.onLoad({ filter: /\.mp3$/, namespace: 'app' }, ({ path: file }) => ({
      contents: fs.readFileSync(file),
      loader: 'binary'
    }))
    build.onLoad({ filter: /.*/, namespace: 'app' }, ({ path: file }) => ({
      contents: read(file),
      loader: 'js'
    }))
  }
}

async function buildGame() {
  const result = await esbuild.build({
    entryPoints: [path.join(src, 'main.js')],
    bundle: true,
    plugins: [localModules],
    minify: true,
    write: false,
    legalComments: 'none',
    target: 'es2020',
    charset: 'utf8'
  })
  const template = read(path.join(src, 'frame.html'))
  for (const slot of ['/*app*/', '<!--license-->']) {
    if (template.split(slot).length !== 2) throw new Error('Expected one template slot ' + slot)
  }
  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const license = read(path.join(three, '..', 'LICENSE'))
  const html = template.replace('/*app*/', () => js)
    .replace('<!--license-->', () => '<!-- Three.js\n' + license + '\n' + read(path.join(src, 'audio', 'credits.txt')) + '-->')

  if (!fs.existsSync(gameFile) || read(gameFile) !== html) fs.writeFileSync(gameFile, html)
  console.log('Built ' + gameFile + ' (' + Buffer.byteLength(html) + ' bytes)')
}

buildGame().catch(error => {
  console.error(error)
  process.exitCode = 1
})
