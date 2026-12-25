import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { NAME, SHORT_NAME, SITE } from './src/config.ts'

const names: Plugin = {
  name: 'game-name',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SHORT_NAME%', SHORT_NAME).replaceAll('%NAME%', NAME).replaceAll('%SITE%', SITE) },
}

/** Moves the stylesheet below the loading screen, so the screen does not wait for it. */
const loadingFirst: Plugin = {
  name: 'loading-first',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: (html) => {
    const link = html.match(/ *<link rel="stylesheet"[^>]*>\n?/)?.[0]
    if (!link) throw new Error('No stylesheet to move')
    return html.replace(link, '').replace('<!-- styles -->', () => link.trim())
  } },
}

/** Folds the script and styles into index.html, for hosts that take a single page. */
const oneFile: Plugin = {
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html']
    if (page?.type !== 'asset') return
    let html = String(page.source).replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>\n?/g, '')
    for (const [file, out] of Object.entries(bundle)) {
      if (out.type === 'chunk') {
        html = html.replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>\n?/, '')
        // Everything is already in this one script, so there is nothing to preload.
        const code = out.code.replace(/__VITE_PRELOAD__\w*/g, '[]').replaceAll('</script', '<\\/script')
        html = html.replace('</body>', () => `<script type="module">${code}</script>\n</body>`)
        delete bundle[file]
      } else if (file.endsWith('.css')) {
        html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${out.source}</style>`)
        delete bundle[file]
      }
    }
    page.source = html
  },
}

export default defineConfig(({ mode }) => {
  const embed = mode === 'embed'
  return {
    base: './',
    define: { 'import.meta.env.VITE_EMBED': JSON.stringify(embed) },
    build: { outDir: embed ? 'dist-embed' : 'dist', assetsInlineLimit: (file: string, content: Buffer) => embed || (!/\.(mp3|woff2)$|assets.(ambuyat|panggang|wajid|penyaram|share|kampong-ayer|nenek\.)/.test(file) && content.length < 60_000), chunkSizeWarningLimit: 900, copyPublicDir: !embed, rolldownOptions: embed ? { output: { codeSplitting: false } } : {} },
    server: { host: true, port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:8787' } },
    plugins: [
      names,
      loadingFirst,
      VitePWA({
        disable: embed,
        registerType: 'prompt',
        includeAssets: ['icon-192.png'],
        workbox: { globPatterns: ['**/*.{js,css,html,png,webp,woff2,mp3,bin}'] },
        manifest: {
          name: NAME, short_name: SHORT_NAME, description: "Cook Bruneian dishes in nenek's kitchen.",
          display: 'standalone', orientation: 'portrait', background_color: '#0d4a50', theme_color: '#0d4a50',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
      embed && oneFile,
    ],
  }
})
