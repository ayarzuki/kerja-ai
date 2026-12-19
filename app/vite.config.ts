/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Alamat publik situs. Ganti lewat variabel lingkungan SITE_URL saat build
// (mis. di pengaturan build Cloudflare Pages) begitu domain kerja-ai.cv aktif.
const SITE_URL = (process.env.SITE_URL || 'https://kerja-ai.pages.dev').replace(/\/+$/, '')

/** Isi __SITE_URL__ di index.html dan keluarkan robots.txt + sitemap.xml. */
function siteMeta(): Plugin {
  return {
    name: 'kerja-ai-site-meta',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      })
      // Rute aplikasi memakai hash (#/), jadi hanya halaman akar yang bisa diindeks.
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteMeta()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
})
