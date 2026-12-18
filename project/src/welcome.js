import { music } from './audio/music.js'

const $ = id => document.getElementById(id)
const menu = $('welcome')
const loader = $('start')
const proof = location.hash === '#proof'

function startGame() {
  $('ui').hidden = false
  // esbuild inlines the game. Delay scene creation and all game input until now.
  import('./main.js').catch(error => {
    console.error(error)
    $('ui').hidden = true
    loader.classList.add('failed')
    loader.querySelector('span').textContent = 'Unable to load. Please enable WebGL 2 and hardware acceleration.'
  })
}

function enter() {
  $('weather').dataset.initial = menu.dataset.time
  menu.remove()
  loader.hidden = false
  if (proof) startGame()
  else requestAnimationFrame(() => requestAnimationFrame(startGame))
}

function setupMenu() {
  const times = menu.querySelectorAll('#sunlight button')
  times.forEach((button, index) => {
    button.onclick = () => {
      menu.dataset.time = index
      times.forEach(item => item.setAttribute('aria-pressed', item === button))
    }
  })

  const sound = $('menuMusic')
  sound.onclick = () => {
    try { sound.setAttribute('aria-pressed', music()) }
    catch { sound.disabled = true; sound.title = 'Music unavailable' }
  }

  const screen = $('menuScreen')
  screen.hidden = !document.fullscreenEnabled
  screen.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { screen.hidden = true }
  }
  document.onfullscreenchange = () => screen.setAttribute('aria-pressed', !!document.fullscreenElement)
  $('begin').addEventListener('click', enter, { once: true })
  $('begin').disabled = false
}

if (proof) enter()
else setupMenu()
