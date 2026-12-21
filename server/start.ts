import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { createServer } from 'node:http'
import express from 'express'
import { createApi } from './api.ts'

const dev = process.argv.includes('--dev')
const app = createApi(new DatabaseSync(process.env.DB_PATH ?? 'planer.sqlite'))
const server = createServer(app)
if (dev) {
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*path}', (_, res) => res.sendFile(resolve('dist/index.html')))
}
const port = Number(process.env.PORT ?? 5173)
const host = process.env.HOST ?? '127.0.0.1'
server.listen(port, host, () => console.log(`Планер → http://${host}:${port}`))
