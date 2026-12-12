import { expect, test } from '@playwright/test'

test('renders SSR data and hydrates without page errors', async ({ page }) => {
  const pageErrors: Error[] = []
  const consoleErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })

  const response = await page.goto('/')

  expect(response?.status()).toBe(200)
  await expect(page.locator('p').filter({ hasText: 'API health: ok' })).toBeVisible()
  await page.getByRole('button', { name: /system selected; switch to light/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('exposes readiness with security headers', async ({ request }) => {
  const response = await request.get('/api/health/ready')

  expect(response.status()).toBe(200)
  expect(response.headers()['cache-control']).toBe('no-store')
  expect(response.headers()['x-robots-tag']).toBe('noindex')
  expect(response.headers()['x-request-id']).toBeTruthy()
  expect(response.headers()['content-security-policy']).toContain("script-src 'self' 'nonce-")
  expect(response.headers()['content-security-policy']).not.toContain("'unsafe-inline'")
  await expect(response.json()).resolves.toMatchObject({
    status: 'ok',
    version: 'e2e',
    kind: 'readiness',
    checks: { application: 'ok' },
  })
})

test('serves the generated sitemap with the home page canonical URL', async ({ page, request }) => {
  await page.goto('/')
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(canonical).toBeTruthy()

  const response = await request.get('/sitemap.xml')

  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('xml')
  expect(await response.text()).toContain(`<loc>${canonical}</loc>`)
})

test('returns a real 404 page', async ({ page }) => {
  const response = await page.goto('/missing')

  expect(response?.status()).toBe(404)
  expect(response?.headers()['x-robots-tag']).toBe('noindex')
  await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible()
})

test('exposes the saved theme and next action after hydration', async ({ page }) => {
  await page.goto('/')
  const toggle = page.getByRole('button', { name: /toggle theme/i })
  await expect(toggle).toHaveAccessibleName(/system selected; switch to light/)
  await toggle.click()
  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAccessibleName(/dark selected; switch to system/)
  await toggle.press('Enter')
  await expect(toggle).toHaveAccessibleName(/system selected; switch to light/)
})

test('serves identical immutable JavaScript with Brotli, gzip or no compression', async ({ page, request }) => {
  await page.goto('/')
  const asset = await page.locator('link[rel="modulepreload"][href$=".js"]').first().getAttribute('href')
  if (!asset) throw new Error('Missing entry module preload')
  const getAsset = (encoding: string) => request.get(asset, { headers: { 'Accept-Encoding': encoding } })
  const [original, gzip, brotli] = await Promise.all([getAsset('identity'), getAsset('gzip'), getAsset('br')])
  expect(original.headers()['content-encoding']).toBeUndefined()
  expect(gzip.headers()['content-encoding']).toBe('gzip')
  expect(brotli.headers()['content-encoding']).toBe('br')
  const originalText = await original.text()
  for (const response of [gzip, brotli]) {
    expect(response.status()).toBe(200)
    expect(response.headers().vary?.toLowerCase()).toContain('accept-encoding')
    expect(response.headers()['cache-control']).toContain('immutable')
    expect(Number(response.headers()['content-length'])).toBeLessThan(Number(original.headers()['content-length']))
    expect(await response.text()).toBe(originalText)
  }
})
