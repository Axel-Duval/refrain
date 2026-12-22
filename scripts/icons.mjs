// Draws the PNG icons of the manifest from web/public/logo.svg. Run with `node scripts/icons.mjs` after changing the logo.
import { chromium } from "@playwright/test"
import { readFileSync } from "node:fs"

const logo = readFileSync("web/public/logo.svg", "utf8")
const browser = await chromium.launch()
for (const [file, size, scale] of [
  ["icon-192", 192, 0.83],
  ["icon-512", 512, 0.83],
  // Launchers may crop a maskable icon to its central 80%.
  ["icon-maskable-512", 512, 0.6]
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  // A whole number of pixels per square of the drawing keeps its edges sharp.
  const width = Math.floor((size * scale) / 16) * 16
  await page.setContent(
    `<body style="margin:0;height:100vh;display:grid;place-items:center;background:#fbf5e8"><div style="width:${width}px;height:${width}px">${logo}</div></body>`
  )
  await page.screenshot({ path: `web/public/${file}.png` })
  await page.close()
}
await browser.close()
