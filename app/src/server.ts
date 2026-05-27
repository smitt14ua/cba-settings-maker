import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { pack } from 'armapbo'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ADDON_DIR = join(__dirname, '..', '..', 'resources', 'cba', 'addons', 'settings_userconfig')
const PORT = 3000

const prefix = readFileSync(join(ADDON_DIR, '$PBOPREFIX$'), 'utf-8').trim()
const configCpp = readFileSync(join(ADDON_DIR, 'config.cpp'))

const app = new Hono()

app.post('/api/cba-settings', async (c) => {
  const content = await c.req.text()

  if (!content.trim()) {
    return c.text('Request body cannot be empty', 400)
  }

  try {
    const pboData = pack(
      [
        { name: 'config.cpp', data: configCpp },
        { name: 'cba_settings.sqf', data: Buffer.from(content, 'utf-8') },
      ],
      { properties: { prefix } },
    )

    c.header('Content-Type', 'application/octet-stream')
    c.header(
      'Content-Disposition',
      'attachment; filename="cba_settings_userconfig.pbo"',
    )
    return c.body(pboData)
  } catch (err) {
    const e = err as { message?: string }
    console.error('Pack failed:', e.message)
    return c.text(`Pack failed:\n${e.message}`, 500)
  }
})

app.use('/*', serveStatic({ root: './dist' }))
app.get('/*', async (c) => {
  const html = readFileSync(join(process.cwd(), 'dist', 'index.html'), 'utf-8')
  return c.html(html)
})

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Server running at http://localhost:${info.port}`)
})
