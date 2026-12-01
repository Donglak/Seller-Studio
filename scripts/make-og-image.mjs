#!/usr/bin/env node
// Renders public/og.png (1200×630 social preview) with Playwright. Re-run after brand/copy changes:
//   node scripts/make-og-image.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('..', import.meta.url)
const fontFile = fileURLToPath(new URL('node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2', root))
const font = readFileSync(fontFile).toString('base64')
const brand = /name:\s*'([^']+)'/.exec(readFileSync(new URL('supabase/functions/_shared/brand.ts', root), 'utf8'))[1]

const html = `<!doctype html><html><head><style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; color: #e8edfa; font-family: S, sans-serif; display: flex; padding: 72px; gap: 56px;
  background-color: #0e1a3a; background-image: linear-gradient(rgba(154,168,201,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(154,168,201,.08) 1px, transparent 1px); background-size: 48px 48px; }
.l { flex: 1.15; display: flex; flex-direction: column; justify-content: space-between; }
h1 { font-size: 66px; line-height: 1.05; letter-spacing: -0.025em; font-weight: 700; }
.brand { font-size: 28px; font-weight: 700; }
.sub { font-size: 24px; color: #9aa8c9; font-family: system-ui, sans-serif; }
.panel { flex: 0.85; background: #14244d; border: 1px solid #2a3c6e; border-radius: 18px; padding: 40px; display: flex; flex-direction: column; justify-content: center; gap: 26px; }
.row { display: flex; align-items: center; gap: 26px; }
.lbl { font: 600 20px system-ui, sans-serif; color: #9aa8c9; }
.bar { height: 10px; border-radius: 6px; background: #2a3c6e; overflow: hidden; } .bar i { display: block; height: 100%; background: #22d3b6; border-radius: 6px; }
</style></head><body>
<div class="l"><div class="brand">${brand}</div><h1>Scan a niche. See the opportunity before you design.</h1><div class="sub">Free niche report for Etsy digital sellers</div></div>
<div class="panel">
  <div class="row">
    <svg width="150" height="150" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#2a3c6e" stroke-width="10"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke="#22d3b6" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="91.5" transform="rotate(-90 60 60)"/>
      <text x="60" y="72" text-anchor="middle" font-size="36" font-weight="700" fill="#e8edfa" font-family="S">72</text></svg>
    <div><div class="lbl">Opportunity score</div><div style="font-size:26px;font-weight:600;margin-top:6px">toddler busy book</div></div>
  </div>
  <div class="bar"><i style="width:70%"></i></div><div class="bar"><i style="width:45%"></i></div><div class="bar"><i style="width:80%"></i></div>
</div>
</body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: fileURLToPath(new URL('public/og.png', root)) })
await browser.close()
console.log('public/og.png written')
