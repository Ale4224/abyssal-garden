import assert from 'node:assert/strict'
import test from 'node:test'
import { OFFLINE_CAP, PRESTIGE_GOAL, buy, credit, prestige, prestigeGain } from '../src/economy.ts'
import { decode, encode } from '../src/save.ts'
import {
  BIOMES,
  GOALS,
  PULSE_INTERVAL,
  ROUTES,
  UPGRADES,
  type Game,
  canClaim,
  canFinish,
  companionBoost,
  dive,
  diveDuration,
  hatch,
  highestBiome,
  income,
  newGame,
  petRank,
  recordLevels,
  resolvePulse,
  sum,
  tap,
  tick,
  upgrade,
} from '../src/game.ts'

const HOUR = 3600
const elapse = (s: Game, seconds: number) => tick(s, s.savedAt + seconds * 1000)
function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8 * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`)
}

test('one offline hour matches foreground growth, with a reconciled return report and no double credit', () => {
  const s = newGame()
  assert.ok(hatch(s, 0))
  assert.ok(dive(s, 1))
  elapse(s, 17)
  const online = decode(encode(s))
  const startingMoney = s.e.money
  const startingLevels = sum(s.e.levels)
  for (let second = 0; second < HOUR; second++) elapse(online, 1)
  const report = elapse(s, HOUR)
  assert.ok(report)
  assert.equal(report.capped, false)
  assert.ok(report.gained > report.spent && report.spent > 0)
  close(s.e.money, startingMoney + report.gained - report.spent)
  assert.equal(report.levels, sum(s.e.levels) - startingLevels)
  assert.equal(report.eggs, 12)
  assert.equal(s.eggs[1], report.eggs)
  assert.equal(s.routeTime, 17)
  assert.deepEqual(s.eggs, online.eggs)
  assert.deepEqual(s.bestLevels, online.bestLevels)
  assert.deepEqual(s.e.levels, online.e.levels)
  close(s.e.money, online.e.money)
  close(s.e.earned, online.e.earned)
  const snapshot = structuredClone(s)
  for (const delta of [0, -60, NaN, Infinity]) assert.equal(elapse(s, delta), undefined)
  assert.deepEqual(s, snapshot)
})

test('long absences cap both income and eggs, and single trips stop without repeating', () => {
  const s = newGame()
  dive(s, 2)
  const report = elapse(s, OFFLINE_CAP * 3)
  assert.ok(report?.capped)
  assert.equal(s.e.elapsed, OFFLINE_CAP)
  assert.equal(s.totalTime, OFFLINE_CAP)
  assert.equal(report.eggs, OFFLINE_CAP / diveDuration(s, 2))
  assert.equal(s.dives, report.eggs)
  assert.equal(elapse(s, 0), undefined)
  s.repeat = false
  dive(s, 1)
  assert.equal(elapse(s, HOUR)?.eggs, 1)
  assert.equal(s.route, -1)
  assert.equal(s.routeTime, 0)
  assert.equal(elapse(s, HOUR)?.eggs, 0)
})

test('locked routes preserve the current trip and a speed upgrade only affects remaining time', () => {
  const s = newGame()
  assert.ok(dive(s, 1))
  elapse(s, 60)
  assert.equal(dive(s, 3), false)
  assert.equal(s.route, 1)
  assert.equal(s.routeTime, 60)
  const speed = UPGRADES.findIndex((u) => u[4] === 'speed')
  assert.equal(upgrade(s, speed), false)
  credit(s.e, UPGRADES[speed][2])
  assert.ok(upgrade(s, speed))
  assert.equal(upgrade(s, speed), false)
  assert.equal(diveDuration(s, 1), 250)
  elapse(s, 199)
  assert.equal(s.eggs[1], 0)
  elapse(s, 1)
  assert.equal(s.eggs[1], 1)
  for (const i of [1, 2]) {
    credit(s.e, BIOMES[i].at - s.e.lifetime - 1)
    assert.equal(dive(s, 3 * i), false)
    credit(s.e, 1)
    assert.equal(highestBiome(s), i)
    assert.ok(dive(s, 3 * i))
  }
})

test('duplicates hatch together, boost production by rank, and keep contributing when the buddy changes', () => {
  const s = newGame()
  assert.equal(companionBoost(s), 0)
  assert.ok(hatch(s, 0))
  assert.equal(hatch(s, 0), false)
  assert.equal(companionBoost(s), 3)
  assert.equal(income(s), 1.03)
  dive(s, 1)
  elapse(s, HOUR)
  assert.ok(hatch(s, 1))
  assert.equal(s.pets[1], 12)
  assert.equal(s.eggs[1], 0)
  assert.equal(s.buddy, 1)
  assert.equal(companionBoost(s), 3 + 5)
  assert.deepEqual([0, 1, 2, 3, 10, 25, 50, 500].map(petRank), [0, 1, 1, 2, 3, 4, 5, 5])
  const symbiosis = UPGRADES.findIndex((u) => u[4] === 'pet')
  assert.ok(upgrade(s, symbiosis))
  assert.equal(companionBoost(s), 10)
})

test('pulse accuracy and active upgrades change only the intended reward', () => {
  const s = newGame()
  credit(s.e, 1e5)
  buy(s.e, 1, 10)
  const perSecond = income(s)
  const starting = s.e.earned
  close(tap(s), perSecond * 0.1)
  close(resolvePulse(s, 0), perSecond * 3)
  close(resolvePulse(s, 0.8), perSecond * 7)
  close(resolvePulse(s, 1), perSecond * 8)
  close(s.e.earned - starting, perSecond * 18.1)
  assert.equal(s.perfects, 1)
  assert.equal(s.pulses, 3)
  assert.ok(
    upgrade(
      s,
      UPGRADES.findIndex((u) => u[4] === 'tap'),
    ),
  )
  assert.ok(
    upgrade(
      s,
      UPGRADES.findIndex((u) => u[4] === 'pulse'),
    ),
  )
  close(tap(s), perSecond * 0.1 * 1.15)
  close(resolvePulse(s, 0.8), perSecond * 7 * 1.1)
  assert.equal(income(s), perSecond)
})

test('journal milestones, companions, research and incomplete trips survive rebirth', () => {
  const s = newGame()
  assert.equal(canClaim(s, 0), false)
  credit(s.e, 200)
  assert.equal(buy(s.e, 0, 2), 2)
  recordLevels(s)
  assert.equal(canClaim(s, 0), true)
  const before = income(s)
  s.goals[0] = true
  close(income(s), before * 1.01)
  assert.equal(canClaim(s, 0), false)
  assert.ok(hatch(s, 0))
  assert.ok(upgrade(s, 0))
  assert.ok(dive(s, 1))
  elapse(s, 70)
  credit(s.e, PRESTIGE_GOAL)
  const { e, ...persistent } = structuredClone(s)
  assert.equal(prestige(s.e), 1)
  const { e: reborn, ...after } = s
  assert.deepEqual(decode(encode(s)), s)
  assert.deepEqual(after, persistent)
  assert.equal(reborn.lifetime, e.lifetime)
  assert.equal(highestBiome(s), 2)
  assert.equal(reborn.earned, 0)
  assert.deepEqual(reborn.levels, newGame().e.levels)
  recordLevels(s)
  assert.equal(s.bestLevels[0], persistent.bestLevels[0])
  close(income(s), 2 * 1.1 * 1.03 * 1.01)
  elapse(s, 230)
  assert.equal(s.eggs[1], 1)
})

// Both players make identical management decisions at launch and every hour.
// Keep a long trip running if its egg hasn't arrived by the next check-in.
function checkIn(s: Game) {
  ROUTES.forEach((_, i) => hatch(s, i))
  UPGRADES.forEach((_, i) => upgrade(s, i))
  GOALS.forEach((_, i) => {
    if (canClaim(s, i)) s.goals[i] = true
  })
  const missing = s.pets.findIndex((n) => !n)
  if (missing >= 0 && missing !== s.route) dive(s, missing)
}

function campaign(style: 'active' | 'idle' | 'offline') {
  let s = newGame()
  checkIn(s)
  let eligible = 0
  const rebirths: number[] = []
  // Sample the online runs every second for precise eligibility, then replay
  // the idle run in one-hour chunks to verify actual offline check-ins.
  const step = style === 'offline' ? HOUR : 1
  for (let second = step; second <= 24 * HOUR; second += step) {
    elapse(s, step)
    if (style === 'active') {
      if (second % PULSE_INTERVAL === 0) resolvePulse(s, 0.8)
      if (second % 5 === 0) tap(s)
    }
    if (!eligible && prestigeGain(s.e)) eligible = second
    if (second % HOUR !== 0) continue
    checkIn(s)
    s = decode(encode(s))
    if (second === HOUR) {
      assert.ok(s.bestLevels.filter(Boolean).length >= 5)
      assert.ok(s.upgrades.filter(Boolean).length >= 5)
      assert.ok(s.pets[1] > 0)
    }
    if (s.e.resets < 3 && prestige(s.e)) rebirths.push(second / HOUR)
    if (canFinish(s)) {
      const before = income(s)
      s.finished = true
      assert.equal(canFinish(s), false)
      close(income(s), before * 1.25)
      return { eligible, rebirths, victoryHour: second / HOUR }
    }
  }
  assert.fail('Campaign did not reach the ending in a day')
}

test('hourly idle and 80% pulse play both complete the campaign without mandatory tapping', (t) => {
  assert.equal(PULSE_INTERVAL, 22)
  const idle = campaign('idle')
  const active = campaign('active')
  const offline = campaign('offline')
  assert.deepEqual(offline.rebirths, idle.rebirths)
  assert.equal(offline.victoryHour, idle.victoryHour)
  for (const [style, run] of Object.entries({ idle, active })) {
    t.diagnostic(
      `${style}: eligible at ${run.eligible}s, rebirth hours ${run.rebirths.join(', ')}, ending hour ${run.victoryHour}`,
    )
    assert.equal(run.rebirths.length, 3)
    assert.equal(run.rebirths[0], Math.ceil(run.eligible / HOUR))
  }
  assert.ok(idle.eligible > 3 * HOUR && idle.eligible < 6 * HOUR)
  assert.ok(active.eligible > idle.eligible * 0.6 && active.eligible < idle.eligible * 0.9)
  assert.ok(active.victoryHour <= idle.victoryHour)
})
