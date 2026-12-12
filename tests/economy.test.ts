import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AUTO_SHARE,
  OFFLINE_CAP,
  PRESTIGE_GOAL,
  PRODUCERS,
  advance,
  affordable,
  buy,
  collect,
  credit,
  levelBonus,
  newEconomy,
  nextMilestone,
  output,
  prestige,
  prestigeGain,
  price,
  rate,
  spend,
  starBonus,
} from '../src/economy.ts'

test('a new reef produces immediately and offers a meaningful first purchase', () => {
  const reef = newEconomy()
  assert.equal(rate(reef), 1)
  assert.equal(affordable(reef, 0), 1)
  assert.equal(buy(reef, 0), 1)
  assert.equal(rate(reef), 2)
  assert.equal(collect(reef, 7, 1.5), 21)
  assert.equal(reef.elapsed, 0)
  assert.equal(reef.earned, 21)
  assert.equal(reef.lifetime, 21)
})

test('batch purchases cost the sum of their individual rounded levels', () => {
  for (let i = 0; i < PRODUCERS.length; i++) {
    const batch = newEconomy()
    const single = newEconomy()
    const cost = price(batch, i, 10)
    batch.money = single.money = cost - 1
    assert.equal(buy(batch, i, 10), 0)
    assert.equal(affordable(batch, i), 9)
    assert.equal(batch.money, cost - 1)
    batch.money = single.money = cost
    assert.equal(price(batch, i, 'max'), cost)
    assert.equal(buy(batch, i, 'max'), 10)
    for (let j = 0; j < 10; j++) assert.equal(buy(single, i), 1)
    assert.deepEqual(batch, single)
    assert.equal(batch.money, 0)
    assert.equal(buy(batch, i, 'max'), 0)
    assert.equal(price(batch, i, 'max'), price(batch, i))
  }
})

test('each milestone doubles production for all levels of that species', () => {
  const reef = newEconomy()
  for (const [level, bonus, next] of [
    [9, 1, 10],
    [10, 2, 25],
    [25, 4, 50],
    [50, 8, 75],
    [75, 16, 100],
  ]) {
    reef.levels[1] = level
    assert.equal(levelBonus(level), bonus)
    assert.equal(nextMilestone(level), next)
    assert.equal(output(reef, 1, 2), 2 * level * PRODUCERS[1].base * bonus)
    assert.equal(rate(reef, 2), output(reef, 1, 2) + 2)
  }
})

test('manual spending always has access to the full balance, including auto funds', () => {
  const reef = newEconomy()
  const starting = reef.money
  const earned = advance(reef, 3600)
  assert.ok(reef.money >= starting + earned * (1 - AUTO_SHARE))
  assert.equal(reef.money, starting + earned * (1 - AUTO_SHARE) + reef.autoFund)
  assert.ok(spend(reef, reef.money))
  assert.equal(reef.autoFund, 0)
  reef.auto = false
  const oldLevels = reef.levels.slice()
  const income = rate(reef)
  assert.equal(advance(reef, 3600), 3600 * income)
  assert.equal(reef.autoFund, 0)
  assert.deepEqual(reef.levels, oldLevels)
  reef.auto = true
  advance(reef, 60)
  assert.ok(reef.money >= 3600 * income)
})

test('offline catch-up at a partial minute matches foreground play including reinvestment', () => {
  const online = newEconomy()
  advance(online, 37.5)
  const offline = structuredClone(online)
  for (let i = 0; i < 3600; i++) advance(online, 1, 1.5)
  advance(offline, 3600, 1.5)
  assert.deepEqual(online, offline)
})

test('a day away unlocks the full roster without wasting the player’s reserve', () => {
  const reef = newEconomy()
  const gross = advance(reef, OFFLINE_CAP * 3)
  assert.equal(reef.elapsed, OFFLINE_CAP)
  assert.ok(reef.levels.every((n) => n > 0))
  assert.ok(reef.money >= gross * (1 - AUTO_SHARE))
  assert.ok(prestigeGain(reef) > 1)
})

test('prestige rewards deeper runs, preserves lifetime totals and settings, then accelerates growth', () => {
  const reef = newEconomy()
  reef.auto = false
  credit(reef, PRESTIGE_GOAL - 1)
  assert.equal(prestige(reef), 0)
  assert.equal(reef.earned, PRESTIGE_GOAL - 1)
  credit(reef, 1)
  assert.equal(prestigeGain(reef), 1)
  credit(reef, PRESTIGE_GOAL * 3)
  assert.equal(prestige(reef), 2)
  assert.equal(reef.resets, 1)
  assert.equal(reef.auto, false)
  assert.equal(reef.earned, 0)
  assert.equal(reef.money, newEconomy().money)
  assert.deepEqual(reef.levels, newEconomy().levels)
  assert.equal(reef.lifetime, PRESTIGE_GOAL * 4)
  assert.equal(starBonus(reef), 1 + Math.sqrt(2))
  assert.equal(rate(reef), starBonus(reef))
  assert.equal(prestige(reef), 0)
  credit(reef, PRESTIGE_GOAL * 4)
  prestige(reef)
  assert.equal(rate(reef), 3)
})

test('bad time deltas, spends and quantities cannot mint Lumen or stall the simulation', () => {
  const reef = newEconomy()
  for (const invalid of [-1, Infinity, NaN]) {
    assert.equal(advance(reef, invalid), 0)
    assert.equal(credit(reef, invalid), 0)
    assert.equal(spend(reef, invalid), false)
    assert.equal(buy(reef, 0, invalid), 0)
  }
  assert.equal(buy(reef, 0, 0.1), 0)
  assert.equal(buy(reef, -1), 0)
  assert.deepEqual(reef, newEconomy())
})

// Model a 7-second reward every 22 seconds with optional tapping. Both players
// leave auto-growth on and skip external rewards to isolate the base economy.
function timeToPrestige(challenges: boolean, taps: number) {
  const reef = newEconomy()
  for (let t = 1; t <= OFFLINE_CAP; t++) {
    advance(reef, 1)
    if (taps) collect(reef, 0.1 * taps)
    if (challenges && t % 22 === 0) collect(reef, 7)
    if (prestigeGain(reef)) return t
  }
  throw new Error('First prestige took over a day')
}

test('idle grows every hour and active play shortens the first run without making idle obsolete', (t) => {
  const reef = newEconomy()
  const improvements = []
  for (let hour = 1; hour <= 5; hour++) {
    const oldRate = rate(reef)
    advance(reef, 3600)
    assert.ok(rate(reef) > oldRate)
    improvements.push(rate(reef))
    if (hour === 1) assert.ok(reef.levels.filter(Boolean).length >= 5)
  }
  const idle = timeToPrestige(false, 0)
  const challenges = timeToPrestige(true, 0)
  const active = timeToPrestige(true, 2)
  const maximum = timeToPrestige(true, 4)
  t.diagnostic(`Hourly idle rates: ${improvements.join(', ')} Lumen/s`)
  t.diagnostic(
    `First prestige in seconds: idle ${idle}, challenges ${challenges}, active ${active}, maximum ${maximum}`,
  )
  assert.ok(idle > 4 * 3600 && idle < 7 * 3600)
  assert.ok(challenges < idle * 0.85)
  assert.ok(active < challenges && active > idle * 0.6)
  assert.ok(maximum < active && maximum > idle * 0.5)
})
