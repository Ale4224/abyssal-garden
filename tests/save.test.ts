import assert from 'node:assert/strict'
import test from 'node:test'
import { dive, hatch, newGame, resolvePulse, tap, tick, upgrade } from '../src/game.ts'
import { decode, encode, load, save } from '../src/save.ts'

const primary = 'abyssal-garden.v1'
const backup = primary + '.backup'

function mockStorage() {
  const entries = new Map<string, string>()
  const blocked = new Set<string>()
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = {
    getItem(key: string) {
      return entries.get(key) ?? null
    },
    setItem(key: string, value: string) {
      if (blocked.has(key)) throw new Error('Storage quota reached')
      entries.set(key, value)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  return {
    entries,
    blocked,
    restore() {
      if (old) Object.defineProperty(globalThis, 'localStorage', old)
      else Reflect.deleteProperty(globalThis, 'localStorage')
    },
  }
}

test('exports round-trip a played garden without reassigning time or sharing references', () => {
  const g = newGame()
  hatch(g, 0)
  dive(g, 1)
  tap(g)
  resolvePulse(g, 1)
  tick(g, g.savedAt + 3_615_500)
  upgrade(g, 0)
  const copy = decode(encode(g))
  assert.deepEqual(copy, g)
  assert.notEqual(copy.e.levels, g.e.levels)
  assert.equal(copy.routeTime, 15.5)
  assert.equal(copy.eggs[1], 12)
})

test('malformed saves, out-of-range values and incomplete content are rejected', () => {
  const g = newGame()
  for (const text of [
    '',
    '{',
    'null',
    '[]',
    '{}',
    ' '.repeat(70_000),
    encode(g).replace('"money":25', '"money":1e999'),
  ]) {
    assert.throws(() => decode(text), /valid/)
  }
  for (const invalid of [
    { savedAt: -1 },
    { route: 9 },
    { route: 1.5 },
    { routeTime: 1 },
    { route: 0, routeTime: 60 },
    { biome: 3 },
    { buddy: 2 },
    { taps: -1 },
    { eggs: [] },
    { goals: [false] },
    { repeat: 1 },
    { nextPulse: 999 },
    { e: { ...g.e, elapsed: 1e20 } },
    { e: { ...g.e, levels: g.e.levels.map(() => -1) } },
    { e: { ...g.e, autoFund: 100 } },
    { e: { ...g.e, money: null } },
  ]) {
    assert.throws(() => decode(JSON.stringify({ ...g, ...invalid })), /valid/)
  }
})

test('a damaged primary falls back to the last good save, which survives the next write', (t) => {
  const store = mockStorage()
  t.after(store.restore)
  assert.equal(load().warning, undefined)
  const first = newGame()
  const second = structuredClone(first)
  tap(second)
  assert.ok(save(first))
  assert.ok(save(second))
  assert.deepEqual(load().game, second)
  store.entries.set(primary, '{corrupt')
  const restored = load()
  assert.match(restored.warning ?? '', /backup/)
  assert.deepEqual(restored.game, first)
  assert.ok(save(second))
  assert.deepEqual(decode(store.entries.get(backup)!), first)
  second.e.money = NaN
  assert.equal(save(second), false)
  assert.equal(load().game.taps, 1)
  store.entries.set(primary, 'null')
  store.entries.set(backup, 'bad')
  assert.match(load().warning ?? '', /Import/)
})

test('quota failures preserve the newest in-memory save and allow a later retry', (t) => {
  const store = mockStorage()
  t.after(store.restore)
  const g = newGame()
  store.blocked.add(backup)
  assert.ok(save(g))
  store.blocked.add(primary)
  tap(g)
  assert.equal(save(g), false)
  assert.equal(decode(store.entries.get(primary)!).taps, 0)
  assert.deepEqual(load().game, g)
  assert.match(load().warning ?? '', /Export/)
  store.blocked.clear()
  assert.ok(save(g))
  assert.equal(load().warning, undefined)
  assert.deepEqual(load().game, g)
})

test('a blocked localStorage getter is safe even on the first visit', (t) => {
  const store = mockStorage()
  t.after(store.restore)
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')!
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Private browsing')
    },
  })
  const { game, warning } = load()
  assert.match(warning ?? '', /Export/)
  tap(game)
  assert.equal(save(game), false)
  assert.deepEqual(load().game, game)
  Object.defineProperty(globalThis, 'localStorage', descriptor)
  assert.ok(save(game))
})
