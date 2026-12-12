import { chromium } from 'playwright-core'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
await mkdir('output', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage()
page.on('pageerror', (error) => console.error(error))
page.on('console', (message) => {
  if (message.type() === 'error') console.error(message.text())
})
const target = pathToFileURL(path.resolve('dist/index.html')).href
const dimensions = process.argv.slice(2)
for (const arg of dimensions) {
  const [width, height] = arg.split('x').map(Number)
  await page.setViewportSize({ width, height })
  if (page.url() !== target) await page.goto(target)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1100)
  await page.screenshot({ path: 'output/look' + width + '.png' })
}
await browser.close()
