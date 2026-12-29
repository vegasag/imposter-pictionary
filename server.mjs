import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'

const app = new Hono()
app.use('*', async (c, next) => {
  await next()
  c.header('Referrer-Policy', 'no-referrer')
  c.header(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'",
  )
  c.header(
    'Cache-Control',
    c.req.path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  )
})
app.get('/health', (c) => c.text('ok'))
app.use('*', serveStatic({ root: './dist' }))

serve({
  fetch: app.fetch,
  hostname: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT || 8080),
})
