import { expect, test } from '@playwright/test'

test('uses the same public brand in page content, social metadata and manifest', async ({ page, request }) => {
  const [manifest] = await Promise.all([request.get('/manifest.json'), page.goto('/')])
  expect(manifest.status()).toBe(200)
  const title = await page.title()
  const description = await page.locator('meta[name="description"]').getAttribute('content')
  expect(title).toBeTruthy()
  if (!description) throw new Error('Missing site description')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
  await expect(page.locator('main').getByText(description, { exact: true })).toBeVisible()
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title)
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description)
  await expect(manifest.json()).resolves.toMatchObject({ name: title, short_name: title, description })
})

test('reuses SSR health data, retains it on error and refreshes it on demand', async ({ page }) => {
  let requests = 0
  await page.route('**/_serverFn/**', async (route) => {
    requests++
    if (requests === 1) return route.fulfill({ status: 503, body: 'Offline' })
    return route.continue()
  })

  const response = await page.goto('/')
  const status = page.getByRole('status')
  const time = page.getByRole('region', { name: 'API health' }).locator('time')
  await expect(page.getByRole('button', { name: /toggle theme/i })).toHaveAccessibleName(/system selected/)
  const timestamp = await time.getAttribute('datetime')
  if (!timestamp) throw new Error('Missing SSR snapshot')
  expect(await response?.text()).toContain(timestamp)
  await expect(status).toHaveText('API health: ok')
  expect(requests).toBe(0)

  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(status).toHaveText('API health: unreachable')
  await expect(time).toHaveAttribute('datetime', timestamp)
  await expect(page.getByText('Last success')).toBeVisible()

  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(status).toHaveText('API health: ok')
  await expect(time).not.toHaveAttribute('datetime', timestamp)
  await expect(page.getByRole('button', { name: 'Refresh' })).toBeEnabled()
  expect(requests).toBe(2)
})

test('keeps the health controls and JSON link accessible on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  const refresh = page.getByRole('button', { name: 'Refresh' })
  await expect(refresh).toBeVisible()
  await expect(page.getByRole('link', { name: /view api response/i })).toHaveAttribute('href', '/api/health')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
