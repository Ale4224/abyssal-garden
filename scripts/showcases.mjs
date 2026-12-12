import { chromium } from 'playwright-core'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { newGame, tick, hatch, dive, upgrade, canClaim, GOALS, UPGRADES } from '../src/game.ts'
import { encode } from '../src/save.ts'
await mkdir('output', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.on('pageerror', (error) => console.error(error))
const target = pathToFileURL(path.resolve('dist/index.html')).href
await page.goto(target)
const s = newGame()
async function load() {
  s.savedAt = Date.now()
  await page.evaluate((str) => sessionStorage.setItem('toLoad', str), encode(s))
  await page.addInitScript(() => localStorage.setItem('abyssal-garden.v1', sessionStorage.getItem('toLoad')))
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
}
async function shot(name) {
  await page.waitForTimeout(450)
  await page.screenshot({ path: 'output/' + name + '.png' })
}
await load()
await shot('garden')
hatch(s, 0)
dive(s, 1)
tick(s, s.savedAt + 3600 * 1000)
hatch(s, 1)
UPGRADES.forEach((_, i) => upgrade(s, i))
GOALS.forEach((_, i) => {
  if (canClaim(s, i)) s.goals[i] = true
})
s.biome = 1
await load()
await shot('ruins')
await page.locator('nav button').first().click()
await shot('routes')
await page.keyboard.press('Escape')
dive(s, 3)
tick(s, s.savedAt + 21600 * 1000)
hatch(s, 3)
s.biome = 2
dive(s, 8)
tick(s, s.savedAt + 86400 * 1000)
hatch(s, 8)
await load()
await shot('deep')
for (const [width, height] of [
  [390, 844],
  [360, 680],
  [768, 1024],
  [900, 768],
]) {
  await page.setViewportSize({ width, height })
  await shot('deep' + width)
}
await browser.close()
