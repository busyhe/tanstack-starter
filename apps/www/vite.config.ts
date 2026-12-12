import { defineConfig, loadEnv, type Plugin } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { parseClientEnv, type ClientEnv } from './src/env-schema.ts'
import { createManifest } from './src/config/metadata.ts'
import { sitemapPages } from './src/config/sitemap.ts'

// Use the same validated metadata in dev and in the static Nitro output.
function siteManifest(env: ClientEnv): Plugin {
  const source = JSON.stringify(createManifest(env))
  return {
    name: 'site-manifest',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== '/manifest.json' || !['GET', 'HEAD'].includes(request.method ?? '')) {
          return next()
        }
        response.setHeader('Content-Type', 'application/manifest+json; charset=utf-8')
        response.end(source)
      })
    },
    generateBundle() {
      if (this.environment.name === 'client') this.emitFile({ type: 'asset', fileName: 'manifest.json', source })
    },
  }
}

const config = defineConfig(({ command, mode }) => {
  const processClientEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.startsWith('VITE_')))
  const env = parseClientEnv({ ...loadEnv(mode, process.cwd(), 'VITE_'), ...processClientEnv }, command === 'build')
  const nitroPlugins = nitro({
    compressPublicAssets: { gzip: true, brotli: true },
  })

  if (command === 'build') {
    // Index the sitemap and page manifest after TanStack Start writes them.
    const nitroMain = nitroPlugins.find((plugin) => plugin.name === 'nitro:main')
    if (nitroMain) nitroMain.enforce = 'post'
  }

  return {
    plugins: [
      siteManifest(env),
      devtools(),
      tailwindcss(),
      tanstackStart({
        pages: sitemapPages,
        sitemap: { host: env.VITE_SITE_URL },
      }),
      nitroPlugins,
      viteReact(),
    ],
    resolve: {
      tsconfigPaths: true,
    },
  }
})

export default config
