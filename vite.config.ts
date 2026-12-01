import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// robots.txt + sitemap.xml for the public pages, generated at build time from VITE_SITE_URL
// (e.g. https://your-domain.com). Without it, robots.txt disallows indexing (staging/previews).
function seoFiles(): Plugin {
  const PUBLIC_PATHS = ['/', '/pricing', '/terms', '/privacy', '/refunds']
  return {
    name: 'seo-files',
    apply: 'build',
    generateBundle() {
      const site = process.env.VITE_SITE_URL?.replace(/\/$/, '')
      const robots = site
        ? ['User-agent: *', 'Allow: /', 'Disallow: /dashboard', 'Disallow: /apps/', 'Disallow: /claim', `Sitemap: ${site}/sitemap.xml`]
        : ['User-agent: *', 'Disallow: /']
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' })
      if (site) {
        const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${site}${p}</loc></url>`)
        const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>']
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml.join('\n') + '\n' })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoFiles()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./supabase/functions/_shared', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: {
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
  },
})
