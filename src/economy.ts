// All time values are in seconds. UI actions and offline catch-up share this model.
export interface Economy {
  money: number
  earned: number
  lifetime: number
  levels: number[]
  stars: number
  resets: number
  elapsed: number
  auto: boolean
  autoFund: number
}

export const PRODUCERS = [
  { name: 'Glowkelp', cost: 15, base: 1, description: 'Its golden tips gather the last rays of daylight.' },
  {
    name: 'Fan Coral',
    cost: 180,
    base: 5,
    description: 'Fine branches comb drifting sparks from the current.',
  },
  { name: 'Moon Jellies', cost: 3_200, base: 40, description: 'Each slow pulse scatters a halo of light.' },
  {
    name: 'Sun Sponge',
    cost: 85_000,
    base: 450,
    description: 'Tiny chambers store the warmth of a thousand dawns.',
  },
  {
    name: 'Lanternfish',
    cost: 2_500_000,
    base: 6_000,
    description: 'A shoal of living lights leads the way into the dark.',
  },
  {
    name: 'Prism Clams',
    cost: 85_000_000,
    base: 85_000,
    description: 'Their mirrored shells split each spark into a rainbow.',
  },
  {
    name: 'Star Anemone',
    cost: 3_200_000_000,
    base: 1_400_000,
    description: 'Starlight blooms at the tip of every tendril.',
  },
  {
    name: 'Crystal Vent',
    cost: 150_000_000_000,
    base: 28_000_000,
    description: 'Hot springs carry liquid light up from the mantle.',
  },
  {
    name: 'Ancient Leviathan',
    cost: 8_000_000_000_000,
    base: 640_000_000,
    description: 'A single breath wakes the sleeping abyss.',
  },
]

export const AUTO_INTERVAL = 60
export const AUTO_SHARE = 0.75
export const OFFLINE_CAP = 24 * 60 * 60
export const PRESTIGE_GOAL = 100_000_000_000
export const MAX_LEVEL = 1_000
export const MILESTONES = [10, ...Array.from({ length: MAX_LEVEL / 25 }, (_, i) => (i + 1) * 25)]
const GROWTH = 1.15

export function newEconomy(): Economy {
  return {
    money: 25,
    earned: 0,
    lifetime: 0,
    levels: PRODUCERS.map((_, i) => (i === 0 ? 1 : 0)),
    stars: 0,
    resets: 0,
    elapsed: 0,
    auto: true,
    autoFund: 0,
  }
}

export function nextMilestone(level: number): number {
  return MILESTONES.find((n) => n > level) ?? Infinity
}

export function levelBonus(level: number): number {
  return 2 ** (Number(level >= 10) + Math.floor(level / 25))
}

export function starBonus(e: Economy): number {
  return 1 + Math.sqrt(e.stars)
}

function baseOutput(i: number, level: number): number {
  return PRODUCERS[i].base * level * levelBonus(level)
}

export function output(e: Economy, i: number, boost = 1): number {
  return baseOutput(i, e.levels[i]) * starBonus(e) * boost
}

function baseRate(e: Economy): number {
  return e.levels.reduce((sum, level, i) => sum + baseOutput(i, level), 0)
}

export function rate(e: Economy, boost = 1): number {
  return baseRate(e) * starBonus(e) * boost
}

function unitPrice(i: number, level: number): number {
  return level >= MAX_LEVEL ? Infinity : Math.ceil(PRODUCERS[i].cost * GROWTH ** level)
}

// Sum the rounded prices so that buying a batch always costs exactly as much
// as buying its individual levels. The final level is a guard for imported saves.
export function affordable(e: Economy, i: number): number {
  let spent = 0
  let count = 0
  while (e.levels[i] + count < MAX_LEVEL) {
    spent += unitPrice(i, e.levels[i] + count)
    if (spent > e.money) break
    count++
  }
  return count
}

export function price(e: Economy, i: number, qty: number | 'max' = 1): number {
  const count = qty === 'max' ? Math.max(1, affordable(e, i)) : qty
  if (!Number.isInteger(count) || count < 1 || e.levels[i] + count > MAX_LEVEL) return Infinity
  let total = 0
  for (let j = 0; j < count; j++) total += unitPrice(i, e.levels[i] + j)
  return total
}

export function spend(e: Economy, amount: number): boolean {
  if (!Number.isFinite(amount) || amount < 0 || amount > e.money) return false
  e.money -= amount
  e.autoFund = Math.min(e.autoFund, e.money)
  return true
}

export function buy(e: Economy, i: number, qty: number | 'max' = 1): number {
  if (!Number.isInteger(i) || i < 0 || i >= PRODUCERS.length) return 0
  const count = qty === 'max' ? affordable(e, i) : qty
  if (!spend(e, price(e, i, count))) return 0
  e.levels[i] += count
  return count
}

export function credit(e: Economy, amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0
  e.money += amount
  e.earned += amount
  e.lifetime += amount
  e.autoFund = e.auto ? Math.min(e.money, e.autoFund + AUTO_SHARE * amount) : 0
  return amount
}

export function collect(e: Economy, seconds = 10, boost = 1): number {
  return credit(e, rate(e, boost) * seconds)
}

function reinvest(e: Economy) {
  // Choose the shortest time to pay back a level, including the wait to afford
  // it. This lets the garden save for a new species instead of buying cheap
  // levels forever. Shared production multipliers cancel out of the comparison.
  while (e.autoFund >= PRODUCERS[0].cost) {
    const income = baseRate(e)
    let best = -1
    let shortest = Infinity
    for (let i = 0; i < PRODUCERS.length; i++) {
      const level = e.levels[i]
      const cost = unitPrice(i, level)
      const extra = baseOutput(i, level + 1) - baseOutput(i, level)
      const wait = Math.max(0, cost - e.autoFund) / (income * AUTO_SHARE)
      const payback = wait + cost / extra
      if (payback < shortest) {
        shortest = payback
        best = i
      }
    }
    if (best < 0) break
    const cost = unitPrice(best, e.levels[best])
    if (cost > e.autoFund) break
    e.autoFund -= cost
    e.money -= cost
    e.levels[best]++
  }
}

// Return gross production. Callers can also compare money and levels before
// and after this call to show the player how much the garden reinvested.
export function advance(e: Economy, seconds: number, boost = 1): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  const end = e.elapsed + Math.min(seconds, OFFLINE_CAP)
  if (!Number.isFinite(end) || end > Number.MAX_SAFE_INTEGER) return 0
  let income = 0
  if (e.auto) {
    let tick = (Math.floor(e.elapsed / AUTO_INTERVAL) + 1) * AUTO_INTERVAL
    while (tick <= end) {
      income += collect(e, tick - e.elapsed, boost)
      e.elapsed = tick
      reinvest(e)
      tick += AUTO_INTERVAL
    }
  }
  income += collect(e, end - e.elapsed, boost)
  e.elapsed = end
  return income
}

export function prestigeGain(e: Economy): number {
  return e.earned < PRESTIGE_GOAL ? 0 : 1 + Math.floor(Math.log2(e.earned / PRESTIGE_GOAL) / 2)
}

export function prestige(e: Economy): number {
  const gain = prestigeGain(e)
  if (!gain) return 0
  Object.assign(e, newEconomy(), {
    lifetime: e.lifetime,
    stars: e.stars + gain,
    resets: e.resets + 1,
    auto: e.auto,
  })
  return gain
}
