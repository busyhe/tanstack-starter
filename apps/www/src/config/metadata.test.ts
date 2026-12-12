import { describe, expect, it } from 'vitest'
import { parseClientEnv } from '@/env-schema'
import { createManifest, siteMetadata } from '@/config/metadata'

describe('site metadata', () => {
  it('uses the same defaults for the page and installable app', () => {
    const env = parseClientEnv({}, false)
    const metadata = siteMetadata(env)
    expect(createManifest(env)).toMatchObject({ ...metadata, short_name: metadata.name })
  })

  it('uses the configured branding without copying unrelated settings into the manifest', () => {
    const env = parseClientEnv(
      {
        VITE_SITE_URL: 'https://example.org',
        VITE_SITE_NAME: '  示例应用  ',
        VITE_SITE_DESCRIPTION: 'Site "A" & B',
        VITE_GA_ID: 'G-TEST',
      },
      true,
    )
    const manifest = createManifest(env)
    expect(manifest).toMatchObject({
      name: '示例应用',
      short_name: '示例应用',
      description: 'Site "A" & B',
      start_url: '/',
    })
    expect(manifest.icons.length).toBeGreaterThan(0)
    expect(JSON.stringify(manifest)).not.toContain('G-TEST')
  })
})
