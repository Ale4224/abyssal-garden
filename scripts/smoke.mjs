// Run with `node scripts/smoke.mjs` after building. Requires local Chrome.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
const live = process.argv.includes('--live')
page.setDefaultTimeout(live ? 20000 : 5000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
const click = (name) => button(name).click()
const dialog = page.getByRole('dialog')
const inDialog = (name) => page.getByRole('dialog', { name, exact: true }).waitFor()
const close = () => click('Close')
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('abyssal-garden.v1')))
const stat = (name) => dialog.locator('.statGrid > div').filter({ hasText: name }).locator('b').innerText()
const level = async (name) => Number((await button(name + ' details').innerText()).match(/Lv\. (\d+)/)[1])

// Each document fixes its own offset on load. The outgoing page still saves at
// the old time, so real pagehide, restore and offline calculation paths all run.
await page.addInitScript(() => {
  const offset = Number(sessionStorage.getItem('simulatedAway'))
  const now = Date.now
  Date.now = () => now() + offset
})
async function away(seconds) {
  await page.evaluate((delta) => {
    sessionStorage.setItem(
      'simulatedAway',
      String(Number(sessionStorage.getItem('simulatedAway')) + delta * 1000),
    )
  }, seconds)
  await page.reload()
  await page.getByRole('heading', { name: 'Abyssal Garden' }).waitFor()
  if (seconds >= 60) await inDialog('Welcome back')
}

async function importFile(buffer) {
  const choose = page.waitForEvent('filechooser')
  await click('Import')
  await (await choose).setFiles({ name: 'garden.json', mimeType: 'application/json', buffer })
}

try {
  const url = live
    ? 'https://ale4224.github.io/abyssal-garden/'
    : pathToFileURL(resolve('dist/index.html')).href
  await page.goto(url)
  await page.locator('.jelly img').evaluate((image) => image.decode())
  const swimmer = page.locator('.medusa')
  const pose = await swimmer.evaluate((node) => node.style.transform)
  await page.waitForFunction((initial) => document.querySelector('.medusa').style.transform !== initial, pose)
  await page.locator('.medusa canvas').waitFor()
  await click('Choose region')
  assert.ok(await button(/^Emerald Ruins/).isDisabled())
  assert.ok(await button(/^Starlit Abyss/).isDisabled())
  await close()
  await click(/^Buy 1 Glowkelp/)
  await page.locator('.shopGlint').waitFor({ state: 'attached' })
  assert.equal(await level('Glowkelp'), 2)
  await click('Glowkelp details')
  await inDialog('Glowkelp')
  assert.match(await dialog.innerText(), /Next doubling/)
  await close()
  await button('Collect Lumen from the jellyfish').press('Enter')
  await page.locator('.motes span').waitFor()
  await page.locator('.goldDrop').waitFor({ state: 'attached' })

  await click('Tidal Pulse Ready')
  await page.getByText('Stop inside the golden band').waitFor()
  await click('Stop')
  assert.ok(await button(/^Tidal Pulse/).isDisabled())
  await click('Hatchery')
  await click('Hatch Ember Clownfish')
  await page.locator('.crackingEgg').waitFor({ state: 'attached' })
  await button('Remove Ember Clownfish').waitFor()
  await dialog.getByRole('button', { name: 'Expeditions' }).click()
  await click('Dive in Kelp Crossing')
  await click('Dive in Anemone Bay')
  await click('Keep diving')
  assert.match(await dialog.locator('.voyage').innerText(), /Jade Turtle egg/)
  await close()
  await page.locator('.buddy img').evaluate((image) => image.decode())
  assert.equal((await saved()).taps, 1)
  console.log('PASS  Opening purchases, jellyfish tap, first hatch and expedition')

  await away(24)
  await click('Tidal Pulse Ready')
  for (let i = 0; i < 5; i++) await click('Pop bubble ' + i)
  await page.locator('.toast').filter({ hasText: 'Perfect!' }).waitFor()
  await page.locator('.waveRing.perfect').first().waitFor({ state: 'attached' })
  await away(24)
  await click('Tidal Pulse Ready')
  await click('Number 2')
  assert.ok(await button('Number 2').isEnabled())
  for (let i = 1; i <= 4; i++) await click('Number ' + i)
  await click('Journal')
  await click('Claim all')
  await click('Stats')
  assert.equal(await stat('Tidal Pulses'), '3')
  assert.ok(Number(await stat('Perfect pulses')) >= 2)
  await close()
  console.log('PASS  Three pulse games, cooldowns, journal claims and stats')

  await away(3600)
  assert.ok(Number(await stat('Garden levels')) > 0)
  assert.ok(Number(await stat('Eggs collected')) >= 12)
  assert.match(await stat('Balance change'), /^\+/)
  await click('Return to the garden')
  const grown = await level('Glowkelp')
  await click('×10')
  await click(/^Buy 10 Glowkelp/)
  assert.equal(await level('Glowkelp'), grown + 10)
  await click('Upgrades')
  const before = await page.locator('.speed').innerText()
  await click(/^Buy Photosynthesis/)
  assert.notEqual(await page.locator('.speed').innerText(), before)
  await page.locator('.upgrade').filter({ hasText: 'Photosynthesis' }).getByText('Owned').waitFor()
  await click('Hatchery')
  await click('Hatch Jade Turtle')
  await button('Remove Jade Turtle').waitFor()
  await close()
  await click('Choose region')
  await click(/^Emerald Ruins/)
  assert.equal(await button('Choose region').innerText(), 'Emerald Ruins')
  console.log('PASS  One hour offline, repeated dives, bulk purchases, upgrades and Emerald Ruins')

  await away(6 * 3600)
  await click('Return to the garden')
  await click('Choose region')
  await click(/^Starlit Abyss/)
  assert.equal(await button('Choose region').innerText(), 'Starlit Abyss')
  await click('Rebirth')
  const original = await saved()
  await click('Begin rebirth')
  await click('Cancel')
  await click('Begin rebirth')
  await click('Reset garden & collect')
  await page.locator('.rewardPearl').first().waitFor({ state: 'attached' })
  await button(/^Pearls: [1-9]/).waitFor()
  assert.equal(await level('Glowkelp'), 1)
  assert.equal(await level('Fan Coral'), 0)
  const reborn = await saved()
  assert.equal(reborn.e.resets, 1)
  for (const key of ['upgrades', 'goals', 'pets', 'buddy', 'route', 'biome', 'bestLevels']) {
    assert.deepEqual(reborn[key], original[key], key + ' should survive rebirth')
  }
  await click('Upgrades')
  await page.locator('.upgrade').filter({ hasText: 'Photosynthesis' }).getByText('Owned').waitFor()
  await click('Hatchery')
  await button('Remove Jade Turtle').waitFor()
  await close()
  console.log('PASS  Starlit Abyss, rebirth confirmation, resets and permanent rewards')

  await click('Enable sound')
  await click('Settings')
  const sound = dialog.getByRole('switch', { name: 'Sound' })
  assert.equal(await sound.getAttribute('aria-checked'), 'true')
  await sound.click()
  assert.equal(await sound.getAttribute('aria-checked'), 'false')
  const auto = dialog.getByRole('switch', { name: 'Auto-grow' })
  await auto.click()
  await auto.click()
  const pending = page.waitForEvent('download')
  await click('Export')
  const download = await pending
  assert.match(download.suggestedFilename(), /\.json$/)
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const backup = Buffer.concat(chunks)
  assert.equal(JSON.parse(backup.toString()).e.resets, 1)
  await click('Reset garden')
  assert.ok(await button('Erase garden').isDisabled())
  await dialog.getByRole('checkbox').check()
  await click('Erase garden')
  await button(/^Pearls: 0/).waitFor()
  assert.equal(await button('Choose region').innerText(), 'Sunlit Reef')
  await click('Settings')
  await importFile(Buffer.from('{}'))
  await dialog.getByText(/Could not read/).waitFor()
  await importFile(backup)
  await click('Cancel')
  assert.equal((await saved()).e.resets, 0)
  await importFile(backup)
  await click('Replace garden')
  await button(/^Pearls: [1-9]/).waitFor()
  await away(1)
  assert.equal(await button('Choose region').innerText(), 'Starlit Abyss')
  assert.ok(await button('Enable sound').isVisible())
  assert.deepEqual((await saved()).pets, reborn.pets)
  assert.equal(await page.locator('.warning').count(), 0)
  console.log('PASS  Sound, export, deliberate reset, invalid import, cancellation and restored save')

  await page.setViewportSize({ width: 390, height: 844 })
  await click('Settings')
  await dialog.getByRole('switch', { name: 'Reduce motion' }).click()
  await close()
  await page.locator('main.still').waitFor()
  assert.equal(await page.locator('.medusa canvas').count(), 0)
  await button('Collect Lumen from the jellyfish').click()
  assert.equal(await page.locator('.motes i').count(), 0)
  assert.equal(await swimmer.evaluate((node) => node.style.transform), '')
  const routes = [
    ['Bubble Grotto', 'Blush Octopus', 360],
    ['Amber Steps', 'Honey Seahorse', 360],
    ['Anemone Bay', 'Ember Clownfish', 1],
    ['The Great Arch', 'Constellation Ray', 30],
    ['Glass Sanctuary', 'Petal Axolotl', 60],
    ['Opal Rift', 'Prism Sea Slug', 20],
    ['Midnight Trench', 'Eclipse Koi', 60],
    ['Crown of Stars', 'Pearl Dragon', 1440],
  ]
  for (const [route, creature, minutes] of routes) {
    await click(/^Expeditions/)
    await click('Dive in ' + route)
    await click('Switch route')
    await close()
    await away(60 * minutes)
    await click('Return to the garden')
    await click('Hatchery')
    await click('Hatch ' + creature)
    await button('Remove ' + creature).waitFor()
    await close()
    if ((await saved()).e.resets < 3) {
      await click('Rebirth')
      await click('Begin rebirth')
      await click('Reset garden & collect')
    }
  }
  await click('Journal')
  await click('Rekindle the Heart')
  await inDialog('Heart of the Abyss')
  assert.match(await dialog.innerText(), /25% permanent production/)
  await click('Keep growing')
  await away(1)
  assert.equal((await saved()).finished, true)
  await click('Tidal Pulse Ready')
  for (let i = 1; i <= 4; i++) await click('Number ' + i)
  await page.locator('.toast').filter({ hasText: 'Perfect!' }).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  console.log('PASS  Phone viewport, all expedition routes and companions, three rebirths, campaign finale')
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(
    await page
      .locator('main')
      .ariaSnapshot({ timeout: 1000 })
      .catch(() => 'No main element'),
    errors,
  )
  throw error
} finally {
  await browser.close()
}
