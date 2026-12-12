import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createControlledPromise } from '@tanstack/react-router'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ApiStatus } from '@/components/api-status'
import type { HealthResponse } from '@/lib/api/health'

const queryFn = vi.hoisted(() => vi.fn<() => Promise<HealthResponse>>())
vi.mock('@/lib/api/health', () => ({
  healthQueryOptions: () => ({ queryKey: ['health'], queryFn, retry: false }),
}))

it('allows recovery without a previous snapshot and prevents duplicate refreshes', async () => {
  const client = new QueryClient()
  const pending = createControlledPromise<HealthResponse>()
  queryFn.mockRejectedValueOnce(new Error('Network unavailable')).mockReturnValueOnce(pending)
  render(
    <QueryClientProvider client={client}>
      <ApiStatus />
    </QueryClientProvider>,
  )
  const retry = await screen.findByRole('button', { name: 'Retry' })
  expect(screen.getByRole('status').textContent).toContain('unreachable')
  fireEvent.click(retry)
  await screen.findByText(/checking/)
  expect(retry.hasAttribute('disabled')).toBe(true)
  fireEvent.click(retry)
  expect(queryFn).toHaveBeenCalledTimes(2)

  await act(async () =>
    pending.resolve({ status: 'ok', version: 'test-version', timestamp: '2026-01-01T10:02:03.000Z' }),
  )
  expect(await screen.findByText('test-version')).toBeTruthy()
  expect(screen.getByText('10:02:03 UTC')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toContain('ok')
  expect(screen.getByRole('button', { name: 'Refresh' }).hasAttribute('disabled')).toBe(false)
  client.clear()
})
