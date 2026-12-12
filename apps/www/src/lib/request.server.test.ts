import { notFound, redirect } from '@tanstack/react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { handleRequest } from '@/lib/request.server'

const production = {
  serverEnv: { NODE_ENV: 'production', LOG_LEVEL: 'info' },
  analyticsEnabled: false,
  isServerFn: false,
} as const

const page = new Request('https://example.com/page?ref=private')

describe('request middleware', () => {
  afterEach(() => vi.restoreAllMocks())

  it('binds the headers, logs and downstream context to each request', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const render = () => handleRequest(page, (context) => ({ context, response: new Response('SSR') }), production)

    const [first, second] = await Promise.all([render(), render()])
    if (first instanceof Response || second instanceof Response) throw new Error('Expected a rendered page')
    expect(first.context.requestId).not.toBe(second.context.requestId)
    expect(first.context.cspNonce).not.toBe(second.context.cspNonce)
    const { headers } = first.response
    expect(headers.get('x-request-id')).toBe(first.context.requestId)
    expect(headers.get('content-security-policy')).toContain(`'nonce-${first.context.cspNonce}'`)
    expect(headers.get('content-security-policy')).not.toMatch(/unsafe-|google/)
    expect(headers.get('strict-transport-security')).toContain('max-age=')
    expect(headers.has('x-robots-tag')).toBe(false)
    expect(await first.response.text()).toBe('SSR')
    expect(JSON.parse(info.mock.calls[0]?.[0])).toMatchObject({
      event: 'http_request',
      requestId: first.context.requestId,
      pathname: '/page',
      status: 200,
    })
    expect(info.mock.calls[0]?.[0]).not.toContain('private')
  })

  it('allows configured analytics and marks server functions as non-indexable on custom paths', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    const result = await handleRequest(new Request('http://localhost/rpc'), () => ({ response: new Response() }), {
      ...production,
      analyticsEnabled: true,
      isServerFn: true,
    })
    if (result instanceof Response) throw new Error('Expected a server function result')
    const { headers } = result.response
    expect(headers.get('x-robots-tag')).toBe('noindex')
    expect(headers.has('strict-transport-security')).toBe(false)
    expect(headers.get('content-security-policy')).toContain('https://www.googletagmanager.com')
    expect(headers.get('content-security-policy')).not.toContain("'unsafe-inline'")
  })

  it('omits successful probe logs but keeps failures visible', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    const probe = new Request('https://example.com/api/health/ready')
    for (const status of [200, 503]) {
      await handleRequest(probe, () => ({ response: new Response(null, { status }) }), production)
    }
    expect(info).toHaveBeenCalledTimes(1)
    expect(info.mock.calls[0]?.[0]).toContain('"status":503')
  })

  it('preserves a thrown HTTP response, including its status, headers and body', async () => {
    const result = await handleRequest(
      page,
      () => {
        throw new Response('Slow down', { status: 429, headers: { 'Retry-After': '30' } })
      },
      production,
    )
    expect(result).toBeInstanceOf(Response)
    if (!(result instanceof Response)) throw new Error('Expected an HTTP response')
    expect(result.status).toBe(429)
    expect(result.headers.get('retry-after')).toBe('30')
    expect(result.headers.get('x-robots-tag')).toBe('noindex')
    expect(result.headers.get('x-request-id')).toBeTruthy()
    expect(await result.text()).toBe('Slow down')
  })

  it.each([redirect({ to: '/' }), notFound()])('passes router control flow back to TanStack', async (signal) => {
    await expect(
      handleRequest(
        page,
        () => {
          throw signal
        },
        production,
      ),
    ).rejects.toBe(signal)
  })

  it('reports an opaque, non-cacheable 500 linked to the request log', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = await handleRequest(
      page,
      () => {
        throw new Error('internal detail')
      },
      production,
    )
    if (!(result instanceof Response)) throw new Error('Expected an HTTP response')
    const requestId = result.headers.get('x-request-id')
    expect(requestId).toBeTruthy()
    expect(result.status).toBe(500)
    expect(result.headers.get('cache-control')).toBe('no-store')
    expect(result.headers.get('x-robots-tag')).toBe('noindex')
    expect(await result.json()).toEqual({ error: 'Internal Server Error', requestId })
    expect(JSON.parse(error.mock.calls[0]?.[0])).toMatchObject({ event: 'http_request_error', requestId })
  })
})
