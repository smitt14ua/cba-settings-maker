import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { exec } from 'child_process'
import { promisify } from 'util'
import { cpSync, writeFileSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join, dirname } from 'path'
import { randomUUID } from 'crypto'
import { fileURLToPath } from 'url'

const execAsync = promisify(exec)

const __dirname = dirname(fileURLToPath(import.meta.url))
const RESOURCES_CBA = join(__dirname, '..', '..', 'resources', 'cba')
const PORT = 3000

const app = new Hono()

app.post('/api/cba-settings', async (c) => {
  const content = await c.req.text()

  if (!content.trim()) {
    return c.text('Request body cannot be empty', 400)
  }

  const tempDir = join(tmpdir(), `cba-${randomUUID()}`)

  try {
    cpSync(RESOURCES_CBA, tempDir, { recursive: true })
    writeFileSync(
      join(tempDir, 'addons', 'settings_userconfig', 'cba_settings.sqf'),
      content,
      'utf-8',
    )

    await execAsync('hemtt build --no-bin --no-rap', { cwd: tempDir })

    const pboPath = join(
      tempDir,
      '.hemttout',
      'build',
      'addons',
      'cba_settings_userconfig.pbo',
    )
    const pboData = readFileSync(pboPath)

    c.header('Content-Type', 'application/octet-stream')
    c.header(
      'Content-Disposition',
      'attachment; filename="cba_settings_userconfig.pbo"',
    )
    return c.body(pboData)
  } catch (err) {
    const e = err as { stderr?: string; stdout?: string; message?: string }
    const detail = e.stderr || e.stdout || e.message || 'Unknown error'
    console.error('Build failed:', detail)
    return c.text(`Build failed:\n${detail}`, 500)
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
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
