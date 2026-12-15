import { regions } from '../world/regions.js'

export const storyKey = 'meadow.fourLetters.v1'
export const markKey = i => i === 0 ? 'meadow.stamps.1' : 'meadow.stamps.map.' + i

// Prepare chapter entry points without mutating the current playthrough.
// The second chapter begins at the green door, later ones in the hall.
export function chapterStart(state, index) {
  const unlocked = state.step === 7 ? 3 : state.bound ? 2 : state.post === 3 ? 1 : 0
  if (!Number.isInteger(index) || index < 0 || index > unlocked) return null
  return {
    step: [0, 3, 4, 7][index],
    post: index === 0 ? 0 : 3,
    mask: index >= 2 ? 15 : 0,
    bound: index >= 2,
    heard: index !== 0,
    ribbon: index === 3,
    homecoming: 0,
    region: 0,
    zone: index >= 2 ? 'hall' : 'out',
    stars: state.stars,
    secrets: state.secrets
  }
}

export function readStory() {
  try {
    return JSON.parse(localStorage.getItem(storyKey))
  } catch {
    return globalThis.history?.state?.[storyKey] ?? null
  }
}

export function restartProgress(state, index) {
  const fullReset = index === null
  const next = fullReset ? null : chapterStart(state, index)
  if (!fullReset && !next) return false
  try {
    if (fullReset) {
      for (const i of regions.keys()) localStorage.removeItem(markKey(i))
      localStorage.removeItem(storyKey)
    } else {
      localStorage.setItem(storyKey, JSON.stringify(next))
    }
  } catch {
    // Private file viewers may block storage. A history entry can still carry
    // a chapter checkpoint across a reload in the same tab.
    try {
      if (localStorage.getItem(storyKey) !== null) return false
    } catch {}
    try {
      history.replaceState({ ...history.state, [storyKey]: next }, '')
    } catch { return false }
  }
  location.reload()
  return true
}
