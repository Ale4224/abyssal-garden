import { advance, credit, newEconomy, OFFLINE_CAP, rate, spend, type Economy } from './economy.ts'

export const BIOMES = [
  {
    name: 'Sunlit Reef',
    at: 0,
    art: 'reef',
    depth: '35 m',
    story: 'A single jellyfish keeps watch over a fading garden. Each new light calls another creature home.',
  },
  {
    name: 'Emerald Ruins',
    at: 2500000,
    art: 'ruins',
    depth: '420 m',
    story:
      'The arches of a lost city hum with the same rhythm as your jellyfish. A trail of eggs leads deeper.',
  },
  {
    name: 'Starlit Abyss',
    at: 1e11,
    art: 'abyss',
    depth: '3,800 m',
    story: 'Here, the stars are alive. Gather the nine companions to rekindle the Heart of the Abyss.',
  },
]
export const ROUTES = [
  ['Anemone Bay', 'Ember Clownfish', 1, 'Shelters in the soft arms of a red anemone.'],
  ['Kelp Crossing', 'Jade Turtle', 5, 'Follows the currents back to the beach where it hatched.'],
  ['Bubble Grotto', 'Blush Octopus', 15, 'Collects shiny pebbles in all eight arms.'],
  ['Amber Steps', 'Honey Seahorse', 10, 'Sleeps with its tail curled around a golden fern.'],
  ['The Great Arch', 'Constellation Ray', 30, 'Its spots form a map of the submerged city.'],
  ['Glass Sanctuary', 'Petal Axolotl', 60, 'Its gills bloom like flowers in the first light of dawn.'],
  ['Opal Rift', 'Prism Sea Slug', 20, 'Leaves a rainbow trail on the walls of the rift.'],
  ['Midnight Trench', 'Eclipse Koi', 60, 'Swims in long circles beneath the moonless sea.'],
  ['Crown of Stars', 'Pearl Dragon', 120, 'A guardian born once each time the garden returns to life.'],
] as const
export const UPGRADES = [
  ['Photosynthesis', 'Garden production +10%', 100, 0, 'production', 0.1],
  ['Soft Touch', 'Lumen per tap +15%', 850, 2, 'tap', 0.15],
  ['Echo Chamber', 'Tidal Pulse rewards +10%', 5700, 5, 'pulse', 0.1],
  ['Coral Bloom', 'Garden production +10%', 38000, 1, 'production', 0.1],
  ['Swift Current', 'Expedition speed +20%', 260000, 12, 'speed', 0.2],
  ['Light Harvest', 'Garden production +10%', 1800000, 3, 'production', 0.1],
  ['Symbiosis', 'Companion bonuses +25%', 15000000, 13, 'pet', 0.25],
  ['Golden Touch', 'Lumen per tap +20%', 110000000, 9, 'tap', 0.2],
  ['Resonant Tides', 'Tidal Pulse rewards +15%', 900000000, 6, 'pulse', 0.15],
  ['Living Lanterns', 'Garden production +15%', 6500000000, 4, 'production', 0.15],
  ['Deep Currents', 'Expedition speed +30%', 50000000000, 15, 'speed', 0.3],
  ['Luminous Bond', 'Companion bonuses +50%', 420000000000, 11, 'pet', 0.5],
  ['Crystal Array', 'Garden production +20%', 3.6e12, 7, 'production', 0.2],
  ['Ancient Song', 'Garden production +25%', 2.5e13, 8, 'production', 0.25],
  ['Heart of Light', 'Garden production +40%', 2e14, 10, 'production', 0.4],
] as const
type Bonus = (typeof UPGRADES)[number][4]
export interface Game {
  e: Economy
  savedAt: number
  totalTime: number
  biome: number
  route: number
  routeTime: number
  repeat: boolean
  eggs: number[]
  pets: number[]
  buddy: number
  upgrades: boolean[]
  goals: boolean[]
  taps: number
  pulses: number
  perfects: number
  dives: number
  nextPulse: number
  finished: boolean
  sound: boolean
  reduced: boolean
  bestLevels: number[]
}

const count = (a: (number | boolean)[]) => a.filter(Boolean).length
export const GOALS: [string, string, (s: Game) => number, number, number][] = [
  ['First light', 'Raise Glowkelp to level 3', (s) => s.bestLevels[0], 3, 0],
  ['New arrival', 'Hatch your first companion', (s) => count(s.pets), 1, 13],
  ['In rhythm', 'Complete a Tidal Pulse', (s) => s.pulses, 1, 5],
  ['Red branches', 'Grow a Fan Coral', (s) => s.bestLevels[1], 1, 1],
  ['Underway', 'Complete an expedition', (s) => s.dives, 1, 12],
  ['A gentle touch', 'Tap the jellyfish 50 times', (s) => s.taps, 50, 2],
  ['A little brighter', 'Earn 10K Lumen', (s) => s.e.lifetime, 1e4, 9],
  ['Golden hour', 'Grow a Sun Sponge', (s) => s.bestLevels[3], 1, 3],
  ['Keepers of the reef', 'Hatch 3 species of companion', (s) => count(s.pets), 3, 11],
  ['Master of the tides', 'Finish 10 perfect Tidal Pulses', (s) => s.perfects, 10, 5],
  ['Green cathedral', 'Reach the Emerald Ruins', (s) => s.e.lifetime, BIOMES[1].at, 2],
  ['Inventor', 'Buy 6 upgrades', (s) => count(s.upgrades), 6, 14],
  ['Ancient forest', 'Raise Glowkelp to level 100', (s) => s.bestLevels[0], 100, 0],
  ['Below the surface', 'Complete 25 expeditions', (s) => s.dives, 25, 12],
  ['Prismatic', 'Grow a Prism Clam', (s) => s.bestLevels[5], 1, 5],
  ['Twilight nursery', 'Hatch 6 species of companion', (s) => count(s.pets), 6, 13],
  ['A sea of stars', 'Reach the Starlit Abyss', (s) => s.e.lifetime, 1e11, 6],
  ['Full circle', 'Complete a rebirth', (s) => s.e.resets, 1, 15],
  ['Sleeping giant', 'Wake an Ancient Leviathan', (s) => s.bestLevels[8], 1, 8],
  ['A perfect garden', 'Buy all 15 upgrades', (s) => count(s.upgrades), 15, 7],
  ['Pearl diver', 'Earn 12 rebirth pearls', (s) => s.e.stars, 12, 10],
  ['Deep devotion', 'Complete 100 Tidal Pulses', (s) => s.pulses, 100, 2],
  ['Ocean family', 'Hatch all 9 companion species', (s) => count(s.pets), 9, 11],
  ['An ocean of light', 'Earn 1 quadrillion Lumen', (s) => s.e.lifetime, 1e15, 9],
]
export const ENDING: [string, (s: Game) => number, number][] = [
  ['Discover all garden species', (s) => count(s.bestLevels), 9],
  ['Hatch all companions', (s) => count(s.pets), 9],
  ['Complete three rebirths', (s) => s.e.resets, 3],
  ['Earn 100 trillion lifetime Lumen', (s) => s.e.lifetime, 1e14],
]
export const canFinish = (s: Game) =>
  !s.finished && ENDING.every(([, progress, target]) => progress(s) >= target)
export const canClaim = (s: Game, i: number) => !s.goals[i] && GOALS[i][2](s) >= GOALS[i][3]
export const newGame = (): Game => ({
  e: newEconomy(),
  savedAt: Date.now(),
  totalTime: 0,
  biome: 0,
  route: -1,
  routeTime: 0,
  repeat: true,
  eggs: ROUTES.map((_, i) => Number(i === 0)),
  pets: ROUTES.map(() => 0),
  buddy: -1,
  upgrades: UPGRADES.map(() => false),
  goals: GOALS.map(() => false),
  taps: 0,
  pulses: 0,
  perfects: 0,
  dives: 0,
  nextPulse: 0,
  finished: false,
  sound: false,
  reduced: typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  bestLevels: ROUTES.map((_, i) => Number(i === 0)),
})
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const highestBiome = (s: Game) => BIOMES.filter((b) => s.e.lifetime >= b.at).length - 1
export const bonus = (s: Game, type: Bonus) =>
  UPGRADES.reduce((x, u, i) => x + (s.upgrades[i] && u[4] === type ? u[5] : 0), 1)
export const RANKS = [1, 3, 10, 25, 50]
export const petRank = (n: number) => RANKS.filter((r) => n >= r).length
export const petPercent = (n: number, i: number) => (n ? 2 + Math.floor(i / 3) * 2 + petRank(n) : 0)
export const companionBoost = (s: Game) => sum(s.pets.map(petPercent)) * bonus(s, 'pet')
export const boost = (s: Game) =>
  bonus(s, 'production') *
  (1 + companionBoost(s) / 100) *
  (1 + count(s.goals) * 0.01) *
  (s.finished ? 1.25 : 1)
export const income = (s: Game) => rate(s.e, boost(s))
export const tapValue = (s: Game) => Math.max(1, income(s) * 0.1) * bonus(s, 'tap')
export function tap(s: Game) {
  s.taps++
  return credit(s.e, tapValue(s))
}
export const PULSE_INTERVAL = 22
export function resolvePulse(s: Game, quality: number) {
  s.pulses++
  if (quality === 1) s.perfects++
  return credit(s.e, income(s) * (3 + 5 * quality) * bonus(s, 'pulse'))
}
export const diveDuration = (s: Game, i: number) => (ROUTES[i][2] * 60) / bonus(s, 'speed')
export function dive(s: Game, i: number) {
  if (i >= 0 && (!ROUTES[i] || i >= 3 * (highestBiome(s) + 1))) return false
  s.route = i
  s.routeTime = 0
  return true
}
export function hatch(s: Game, i: number) {
  if (!s.eggs[i]) return false
  s.pets[i] += s.eggs[i]
  s.eggs[i] = 0
  s.buddy = i
  return true
}
export function upgrade(s: Game, i: number) {
  if (!UPGRADES[i] || s.upgrades[i] || !spend(s.e, UPGRADES[i][2])) return false
  s.upgrades[i] = true
  return true
}
export function recordLevels(s: Game) {
  s.e.levels.forEach((v, i) => {
    if (v > s.bestLevels[i]) s.bestLevels[i] = v
  })
}

export interface Away {
  time: number
  capped: boolean
  gained: number
  spent: number
  levels: number
  eggs: number
}
// Apply the identical income and expedition rules to a frame, a hidden tab or a restored save.
export function tick(s: Game, now: number): Away | undefined {
  const lapse = (now - s.savedAt) / 1000
  if (!Number.isFinite(lapse) || lapse <= 0) return
  const time = Math.min(OFFLINE_CAP, lapse)
  const startMoney = s.e.money,
    startLevels = sum(s.e.levels)
  const gained = advance(s.e, time, boost(s))
  s.totalTime += time
  s.savedAt = now
  recordLevels(s)
  let eggs = 0
  if (s.route >= 0) {
    // Store route progress in standard seconds so upgrades never erase progress.
    s.routeTime = Math.round((s.routeTime + time * bonus(s, 'speed')) * 10000) / 10000
    const length = ROUTES[s.route][2] * 60
    if (s.routeTime >= length) {
      eggs = s.repeat ? Math.floor(s.routeTime / length) : 1
      s.dives += eggs
      s.eggs[s.route] += eggs
      if (s.repeat) s.routeTime -= length * eggs
      else dive(s, -1)
    }
  }
  if (lapse >= 60)
    return {
      time,
      capped: lapse > OFFLINE_CAP,
      gained,
      spent: Math.max(0, startMoney + gained - s.e.money),
      levels: sum(s.e.levels) - startLevels,
      eggs,
    }
}

const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc']
export function fmt(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return 'Max'
  if (x >= 1e36) return x.toExponential(2)
  if (x < 1000) return String(Number(x.toFixed(digits)))
  let power = Math.floor(Math.log10(x) / 3)
  if (x / 1000 ** power >= 999.995) power++
  return Number((x / 1000 ** power).toFixed(2)) + units[power]
}
export function duration(seconds: number) {
  let n = Math.max(Math.ceil(seconds), 0)
  const h = Math.floor(n / 3600),
    m = Math.floor(n / 60) % 60
  return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : m ? m + 'm' + (n % 60 ? ' ' + (n % 60) + 's' : '') : n + 's'
}
