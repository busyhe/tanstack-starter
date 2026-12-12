import { createMiddleware, createStart } from '@tanstack/react-start'
import { env } from '@/env'
import { getServerEnv } from '@/env.server'
import { handleRequest } from '@/lib/request.server'

// Fail fast on invalid server configuration.
const serverEnv = getServerEnv()

const requestMiddleware = createMiddleware({ type: 'request' }).server(({ request, next, handlerType }) =>
  handleRequest(request, (context) => next({ context }), {
    serverEnv,
    analyticsEnabled: Boolean(env.VITE_GA_ID),
    isServerFn: handlerType === 'serverFn',
  }),
)

export const startInstance = createStart(() => ({
  requestMiddleware: [requestMiddleware],
}))
