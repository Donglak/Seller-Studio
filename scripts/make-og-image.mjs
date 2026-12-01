#!/usr/bin/env node
// Renders public/og.png (1200×630 social preview) with Playwright. Re-run after brand/copy changes:
//   node scripts/make-og-image.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('..', import.meta.url)
const fontFile = fileURLToPath(new URL('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2', root))
const font = readFileSync(fontFile).toString('base64')
const brand = /name:\s*'([^']+)'/.exec(readFileSync(new URL('supabase/functions/_shared/brand.ts', root), 'utf8'))[1]

const html = `<!doctype html><html><head><style>
@font-face { font-family: B; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 200 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #e4eaf1; color: #16233b; font-family: B, sans-serif; display: flex; padding: 72px; gap: 56px; }
.l { flex: 1.1; display: flex; flex-direction: column; justify-content: space-between; }
h1 { font-size: 74px; line-height: 1.02; letter-spacing: -0.02em; font-weight: 800; }
.brand { font-size: 30px; font-weight: 700; }
.sub { font-size: 26px; color: #5b6779; font-family: system-ui, sans-serif; }
.sheet { flex: 0.9; background: #fff radial-gradient(#b9cbe0 1.4px, transparent 1.6px) 0 0 / 22px 22px; border-radius: 6px;
  box-shadow: 0 24px 50px -28px rgba(22,35,59,.5); padding: 48px; display: flex; flex-direction: column; justify-content: center; }
.lbl { font: 600 22px system-ui, sans-serif; }
.score { font-size: 190px; font-weight: 800; line-height: 1; position: relative; display: inline-block; z-index: 0; }
.score::before { content: ''; position: absolute; inset: 30px -12px 8px -14px; background: #f3de4f; border-radius: 60px 24px 70px 30px; transform: rotate(-2deg); z-index: -1; }
.kw { font: 600 26px system-ui, sans-serif; margin-top: 24px; border-bottom: 3px solid #16233b; padding-bottom: 8px; }
</style></head><body>
<div class="l"><div class="brand">${brand}</div><h1>Know what to make before you make it.</h1><div class="sub">Free niche report for Etsy digital sellers</div></div>
<div class="sheet"><div class="lbl">Opportunity score</div><div><span class="score">72</span></div><div class="kw">toddler busy book</div></div>
</body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: fileURLToPath(new URL('public/og.png', root)) })
await browser.close()
console.log('public/og.png written')
