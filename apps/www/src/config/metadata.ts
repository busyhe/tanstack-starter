import type { ClientEnv } from '../env-schema'
import defaults from './manifest.json' with { type: 'json' }

export function siteMetadata(env: Pick<ClientEnv, 'VITE_SITE_NAME' | 'VITE_SITE_DESCRIPTION'>) {
  return {
    name: env.VITE_SITE_NAME ?? defaults.name,
    description: env.VITE_SITE_DESCRIPTION ?? defaults.description,
  }
}

export function createManifest(env: ClientEnv) {
  const metadata = siteMetadata(env)
  return { ...defaults, ...metadata, short_name: metadata.name }
}
