import { readFileSync as readCardPreview } from 'node:fs'
import { fileURLToPath as cardPreviewPath } from 'node:url'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    {
      name: 'card-image-previews',
      enforce: 'pre',
      resolveId(id: string) {
        const card = /^virtual:card-preview\/([ABC]\.js)\?raw$/.exec(id)
        return card ? '\0card-preview:' + card[1] : null
      },
      load(id: string) {
        const card = /^\0card-preview:([ABC]\.js)$/.exec(id)
        if (!card) return null
        const file = cardPreviewPath(new URL('./' + card[1], import.meta.url))
        this.addWatchFile(file)
        // These three .js files contain HTML. Keep their scripts out of the client bundle.
        const markup = readCardPreview(file, 'utf8')
          .replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi, '')
          .replace(/<(?:meta|base|link|iframe|object|embed)\b[^>]*>/gi, '')
          .replace(/\s(?:on[\w:-]+|value|action|formaction|srcdoc|href|src)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        return 'export default ' + JSON.stringify(markup)
      },
    },
    react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:8787" }
  },
  build: {
    target: "es2022",
    sourcemap: false,
    assetsInlineLimit: 0
  }
});