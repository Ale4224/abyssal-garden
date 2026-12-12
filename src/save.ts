import { MAX_LEVEL } from './economy.ts'
import { BIOMES, PULSE_INTERVAL, ROUTES, newGame, type Game } from './game.ts'

const PRIMARY = 'abyssal-garden.v1'
const BACKUP = PRIMARY + '.backup'
const STORAGE_WARNING = 'Browser storage is unavailable. Export your garden before closing this tab.'
let unsaved: string | undefined

// Use the initial game as the schema, including the lengths of content arrays.
// Only known fields and finite numbers can reach the game or the catch-up loop.
function matches(value: unknown, sample: unknown): boolean {
  if (typeof sample === 'number') return typeof value === 'number' && Number.isFinite(value)
  if (Array.isArray(sample)) {
    return (
      Array.isArray(value) &&
      value.length === sample.length &&
      sample.every((item, i) => matches(value[i], item))
    )
  }
  if (sample && typeof sample === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false
    const fields = Object.entries(sample)
    return (
      Object.keys(value).length === fields.length &&
      fields.every(([key, item]) => matches((value as Record<string, unknown>)[key], item))
    )
  }
  return typeof value === typeof sample
}

function valid(g: Game): boolean {
  if (!matches(g, newGame())) return false
  const { e } = g
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0
  const level = (n: number) => count(n) && n <= MAX_LEVEL
  const index = (n: number) => Number.isInteger(n) && n >= -1 && n < ROUTES.length
  return (
    count(g.savedAt) &&
    g.savedAt <= 8.64e15 &&
    g.nextPulse >= 0 &&
    g.nextPulse <= g.totalTime + PULSE_INTERVAL &&
    [g.totalTime, g.routeTime, e.elapsed].every((t) => t >= 0 && t <= 1e12) &&
    [e.money, e.earned, e.lifetime, e.autoFund].every((n) => n >= 0 && n <= 1e100) &&
    e.autoFund <= e.money &&
    e.levels[0] >= 1 &&
    e.levels.every(level) &&
    g.bestLevels.every(level) &&
    [e.stars, e.resets, g.taps, g.pulses, g.perfects, g.dives].every(count) &&
    count(g.biome) &&
    g.biome < BIOMES.length &&
    index(g.route) &&
    index(g.buddy) &&
    (g.route === -1 ? g.routeTime === 0 : g.routeTime < ROUTES[g.route][2] * 60) &&
    (g.buddy === -1 || g.pets[g.buddy] > 0) &&
    g.eggs.every(count) &&
    g.pets.every(count)
  )
}

export function encode(g: Game): string {
  if (!valid(g)) throw new Error('Cannot save an invalid garden.')
  return JSON.stringify(g)
}

export function decode(text: string): Game {
  const message = 'This is not a valid Abyssal Garden save.'
  if (text.length > 65_536) throw new Error(message)
  let game: Game
  try {
    game = JSON.parse(text)
  } catch {
    throw new Error(message)
  }
  if (!valid(game)) throw new Error(message)
  return game
}

export function load(): { game: Game; warning?: string } {
  if (unsaved) return { game: decode(unsaved), warning: STORAGE_WARNING }
  let warning: string | undefined
  for (const key of [PRIMARY, BACKUP]) {
    let text
    try {
      text = localStorage.getItem(key)
    } catch {
      warning = STORAGE_WARNING
      continue
    }
    if (text === null) continue
    try {
      const game = decode(text)
      return key === PRIMARY ? { game } : { game, warning: 'Recovered your garden from the last backup.' }
    } catch {
      warning ??= 'The saved garden could not be read. Import an exported save to restore it.'
    }
  }
  return { game: newGame(), warning }
}

export function save(g: Game): boolean {
  let next
  try {
    next = encode(g)
  } catch {
    return false
  }
  // A failed write must never roll this tab back to an older save.
  unsaved = next
  try {
    const previous = localStorage.getItem(PRIMARY)
    if (previous && previous !== next) {
      try {
        decode(previous)
        localStorage.setItem(BACKUP, previous)
      } catch {
        // Keep the last known good backup on corruption or quota exhaustion.
      }
    }
    localStorage.setItem(PRIMARY, next)
    unsaved = undefined
    if (!previous) {
      try {
        if (!localStorage.getItem(BACKUP)) localStorage.setItem(BACKUP, next)
      } catch {
        /* The main save succeeded even if the backup didn't fit. */
      }
    }
    return true
  } catch {
    return false
  }
}
