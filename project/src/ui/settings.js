import { chapterNo, chapters } from '../story/story.js'
import { tracks, currentTrack, chooseTrack, cuesEnabled, toggleCues } from '../audio/music.js'

const $ = id => document.getElementById(id)
const styles = `
#settings{z-index:9;pointer-events:auto;background:#04171994;backdrop-filter:blur(7px);padding:12px}
#settingsPanel{position:relative;width:min(466px,100%);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;padding:26px 27px 23px;border-radius:20px;border:1px solid #dab373d1;background:radial-gradient(ellipse at top left,#245257,#123236 55%,#0e262c);box-shadow:inset 0 0 0 5px #143035,inset 0 0 0 6px #dfba7838,0 24px 88px #071d25aa;color:#fff2d5;animation:notice-in .21s ease-out}
#settingsPanel h2{display:flex;align-items:center;gap:12px;color:#ffe4ab;margin:0 36px 19px 0;font:600 26px/1.4 KaiTi,STKaiti,serif;letter-spacing:.14em}
#settingsPanel h2 .i{height:25px;width:25px}
#settingsPanel .close{right:17px;top:22px;color:#ffdfac}
#settingsPanel #helpKey{position:absolute;right:66px;top:22px;color:#d8e5d4;font-size:14px;gap:6px}
#helpKey .i{height:18px;width:18px;color:#ffd38c}
#settingsPanel button{min-height:40px;touch-action:manipulation}
#settingsPanel .opts,#settingsPanel footer{display:flex;align-items:center;gap:10px}
#settingsPanel .opts button{flex:1;min-height:47px;gap:9px;border-radius:10px;font-size:14px;background:#779d9030;border:1px solid #adcfc343}
#settingsPanel .opts button .i{color:#ffd38c;height:19px}
#settingsPanel .opts [aria-pressed=true]{color:#ffe3a8;border-color:#e7c78788;background:#bb8a362b}
#settingsPanel [aria-pressed=true] .slash{display:none}
#trackList{display:flex;gap:4px;margin-top:10px;padding:4px;background:#061d2375;border-radius:12px}
#trackList button{flex:1;min-width:0;border-radius:9px;font-size:14px;color:#bcdbd5}
#trackList button[aria-pressed=true]{background:#e4b05c26;color:#ffe3a8;box-shadow:inset 0 0 0 1px #ffda8777}
#settingsPanel h3{margin:22px 0 10px;font-size:14px;letter-spacing:.12em;color:#ead8ae;font-weight:500;display:flex;align-items:center;gap:12px}
#settingsPanel h3:after{content:'';flex:1;background:linear-gradient(to right,#c3ac743d,transparent);height:1px}
#chapterChoices{display:grid;gap:6px}
#chapterChoices button{width:100%;min-height:53px;border-radius:9px;justify-content:flex-start;background:#072629a6;border:1px solid #edddbe22;padding:10px 14px;gap:13px;color:#fff0cd}
#chapterChoices button[aria-current=true]{border-color:#ecc78391;background:#d5a45117}
#chapterChoices button:disabled{color:#98abac;background:#0c2125;opacity:.86}
#chapterChoices button span{font-size:13px;letter-spacing:.06em;color:#eac78f}
#chapterChoices button:disabled span{color:inherit}
#chapterChoices b{font:600 18px/1.4 KaiTi,STKaiti,serif;letter-spacing:.06em}
#chapterChoices small{margin-left:auto;font-size:12px;color:#bbdacf}
#chapterChoices .i{width:16px;height:16px;margin-left:-6px;color:inherit}
#settingsPanel .opts button:hover,#chapterChoices button:hover{background:#48736b88;border-color:#ffdd9c9c}
#settingsPanel footer{justify-content:space-between;margin-top:22px;border-top:1px solid #ddba722b;padding-top:17px}
#settingsPanel footer button{padding:10px 14px;font-size:15px}
#settingsPanel .primary{min-width:135px;border-radius:26px;color:#4a3012;font-weight:600;background:linear-gradient(#ffe5a7,#f3c476);box-shadow:0 3px 10px #08131340}
#settingsPanel .primary:hover{filter:brightness(1.08)}
#settingsPanel #restart{color:#ffb9a6;font-size:14px;padding:8px 4px}
#settingsPanel #restart .i{width:17px}
#settingsPanel #restart:hover{background:transparent;text-decoration:underline}
#settingsPanel .danger{background:#ffb7a0;color:#562c20}
#settingsPanel p{line-height:1.85;white-space:normal;color:#dfecdf;margin:10px 0;font-size:15px}
#settingsPanel #settingsError{color:#ffc2aa}
#gameBuild{display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0 -11px;color:#aecbc6;font-size:12px}
#gameVersion{letter-spacing:.06em}
#gameBuild #reloadGame{min-height:36px;padding:0 8px;color:#ffdc9a;font-size:13px}
@media(max-width:480px){
 #settingsPanel{padding:21px 18px 18px}
 #settingsPanel h2{font-size:24px;margin-bottom:14px}
 #settingsPanel .close{top:18px;right:12px}
 #settingsPanel #helpKey{top:18px;right:55px}
 #chapterChoices button{padding:10px;gap:8px}
 #chapterChoices b{font-size:16px;letter-spacing:.015em}
 #settingsPanel footer button{font-size:14px}
 #settingsPanel .primary{min-width:112px}
}
@media(max-width:365px){#chapterChoices .i,#settingsPanel .opts .i,#restart .i,#helpKey .i{display:none}}
@media(max-height:500px){#settingsPanel #helpKey{top:10px}}
@media(max-height:500px){#settingsPanel{padding-top:14px;padding-bottom:13px}#settingsPanel h2{font-size:22px;margin-bottom:8px}#settingsPanel .close{top:10px}#settingsPanel h3,#settingsPanel footer{margin-top:10px}#settingsPanel footer{padding-top:8px}#chapterChoices button,#settingsPanel .opts button{min-height:38px;padding:6px 12px}}
`

export function settingsPanel(g, svg, command) {
  const plot = g.story
  const style = document.createElement('style')
  style.textContent = styles
  document.head.append(style)
  $('ui').insertAdjacentHTML('beforeend', `
    <div class="overlay" id="settings" hidden>
      <section id="settingsPanel" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">
        <button id="settingsClose" class="close" aria-label="返回">${svg('x')}</button>
        <h2 id="settingsTitle"></h2>
        <div id="settingsHome">
          <button id="helpKey">${svg('guide')}旅行指南</button>
          <div class="opts">
            <button id="soundSetting">${svg('note')}<span></span></button>
            <button id="cueSetting">${svg('note')}<span></span></button>
          </div>
          <div id="trackList" role="group" aria-label="选择配乐">
            ${tracks.map(name => '<button>' + name + '</button>').join('')}
          </div>
          <h3>重玩章节</h3>
          <div id="chapterChoices"></div>
          <footer>
            <button id="restart">${svg('reset')}重置游戏进度</button>
            <button id="resume" class="primary">继续游戏</button>
          </footer>
          <div id="gameBuild"><span id="gameVersion"></span><button id="reloadGame" hidden>重新加载</button></div>
        </div>
        <div id="settingsConfirm" hidden>
          <p id="settingsWarning"></p>
          <p id="settingsError" role="alert" hidden></p>
          <footer><button id="cancelProgress">取消</button><button class="primary" id="confirmProgress"></button></footer>
        </div>
      </section>
    </div>`)

  $('gameVersion').textContent = '版本 ' + document.querySelector('meta[name="game-version"]').content
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    const reloadGame = () => {
      const url = new URL(location.href)
      url.searchParams.set('_fresh', String(Date.now()))
      location.replace(url.href)
    }
    $('reloadGame').hidden = false
    $('reloadGame').onclick = reloadGame
    // History can restore a complete running page without contacting Nginx.
    // Normal navigation and switching tabs should not trigger a second load.
    window.addEventListener('pageshow', event => {
      if (event.persisted && navigator.onLine) reloadGame()
    })
  }

  let pending, fromSettings = false
  const rows = chapters.map((name, index) => {
    const button = document.createElement('button')
    button.dataset.chapter = index + 1
    button.onclick = () => ask(index)
    $('chapterChoices').append(button)
    return button
  })
  const choices = [...$('trackList').children]
  choices.forEach((button, index) => {
    button.onclick = () => {
      chooseTrack(index)
      if ($('music').getAttribute('aria-pressed') !== 'true') $('music').click()
      syncSound()
    }
  })
  function syncSound() {
    choices.forEach((button, index) => button.setAttribute('aria-pressed', String(index === currentTrack())))
    const on = $('music').getAttribute('aria-pressed') === 'true'
    $('soundSetting').setAttribute('aria-pressed', String(on))
    $('soundSetting').querySelector('span').textContent = on ? '背景音乐 · 开' : '背景音乐 · 关'
    $('cueSetting').setAttribute('aria-pressed', String(cuesEnabled()))
    $('cueSetting').querySelector('span').textContent = cuesEnabled() ? '互动配乐 · 开' : '互动配乐 · 关'
  }
  function home(focus) {
    pending = undefined
    $('settingsHome').hidden = false
    $('settingsConfirm').hidden = true
    $('settingsTitle').innerHTML = svg('gear') + '游戏设置'
    syncSound()
    rows.forEach((button, index) => {
      const current = index === plot.chapter && !plot.finished
      const locked = index > plot.chapter
      const label = locked ? '未开启' : current ? '本章' : !plot.finished && index === plot.completed - 1 ? '上一章' : '已完成'
      button.disabled = locked
      button.setAttribute('aria-current', String(current))
      button.innerHTML = '<span>' + chapterNo[index] + '</span><b>' + chapters[index] + '</b><small>' + label + '</small>' + svg(locked ? 'lock' : 'right')
    })
    $('settingsPanel').scrollTop = 0
    focus?.focus({ preventScroll: true })
  }
  function ask(index) {
    const reset = index === null
    pending = index
    $('settingsHome').hidden = true
    $('settingsConfirm').hidden = false
    $('settingsTitle').textContent = reset ? '重置游戏进度？' : '重玩' + chapterNo[index] + '？'
    $('settingsWarning').textContent = reset
      ? '将清空本游戏的剧情、回信、旅行印记和所有探索记录，回到最初的草坡。此操作无法撤销。'
      : '将从《' + chapters[index] + '》开头重新开始，本章及之后的剧情进度会被覆盖。已收集的旅行印记和探索发现会保留。'
    $('settingsError').hidden = true
    $('confirmProgress').textContent = reset ? '确认重置' : '重新开始'
    $('confirmProgress').classList.toggle('danger', reset)
    $('settingsPanel').scrollTop = 0
    $('cancelProgress').focus({ preventScroll: true })
  }
  function back() {
    if (pending === undefined) return false
    home(pending === null ? $('restart') : rows[pending])
    return true
  }
  $('restart').onclick = () => ask(null)
  $('cancelProgress').onclick = back
  $('confirmProgress').onclick = () => {
    if (pending === undefined) return
    if (!plot.restart(pending)) {
      $('settingsError').textContent = '无法更新存档。请检查浏览器是否允许本地存储。'
      $('settingsError').hidden = false
    }
  }
  $('soundSetting').onclick = () => { $('music').click(); syncSound() }
  $('cueSetting').onclick = () => { toggleCues(); syncSound() }
  $('helpKey').onclick = () => command('h')
  $('settingsClose').onclick = $('resume').onclick = () => command('escape')
  $('settings').onclick = e => { if (e.target === $('settings')) command('escape') }
  function refresh() {
    const open = g.modal === 'settings'
    if (open && $('settings').hidden) {
      $('settings').hidden = false
      home(fromSettings ? $('helpKey') : $('resume'))
    }
    fromSettings = !$('settings').hidden && g.modal === 'help'
    $('settings').hidden = !open
  }
  return { refresh, back, get returnToSettings() { return fromSettings } }
}
