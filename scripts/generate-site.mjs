import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { renderHome, renderVersionIndex, renderCommand } from './markdown.mjs'
import { sitemapEntries } from './sitemap.mjs'
import { renderCommandSvg, renderOgPng, renderVersionSvg } from './og.mjs'

const output = 'storage/generated'
const port = process.env.PRERENDER_PORT || '13715'
const origin = `http://127.0.0.1:${port}`
const { laravel } = JSON.parse(await readFile('manifest.json', 'utf8'))
const routes = [{ path: '', markdown: renderHome }]
for (const version of laravel) {
  const commands = JSON.parse(await readFile(`assets/${version}.json`, 'utf8'))
  routes.push({ path: version, version, markdown: (explicit) => renderVersionIndex(version, commands, explicit), svg: () => renderVersionSvg({ version, count: commands.length }) })
  for (const command of commands) {
    const slug = command.name.replace(':', '')
    if (!/^[\w-]+$/.test(slug)) throw new Error(`Invalid command slug: ${slug}`)
    routes.push({ path: `${version}/${slug}`, version, markdown: (explicit) => renderCommand(command, version, explicit), svg: () => renderCommandSvg({ command: command.name, description: sanitise(command.description), version }) })
  }
}
if (new Set(routes.map(({ path }) => path)).size !== routes.length) throw new Error('Duplicate command URL')

function sanitise(text) {
  const cleaned = String(text).replace(/\s+/g, ' ').trim()
  if (cleaned.length <= 200) return cleaned
  const truncated = cleaned.slice(0, 199)
  const lastSpace = truncated.lastIndexOf(' ')
  return (lastSpace > 120 ? truncated.slice(0, lastSpace) : truncated) + '…'
}

async function write(path, body) {
  const file = `${staging}/${path}`
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, body)
}

async function ready(url, child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`Process for ${url} exited (${child.exitCode})`)
    try {
      const result = await fetch(url, { signal: AbortSignal.timeout(1000) })
      if (result.ok) return
    } catch { /* Server still starting. */ }
    await setTimeout(100)
  }
  throw new Error(`Server did not start: ${url}`)
}

await mkdir(dirname(output), { recursive: true })
const staging = await mkdtemp(`${output}-`)
const ssr = spawn(process.execPath, ['bootstrap/ssr/app.js'], { stdio: 'inherit' })
const app = spawn(process.env.ARTISAN_BINARY || 'target/debug/artisan-page', ['serve'], {
  env: { ...process.env, APP_ENV: 'production', APP_DEBUG: 'false', APP_KEY: `base64:${randomBytes(32).toString('base64')}`, APP_URL: origin, SERVER_HOST: '127.0.0.1', SERVER_PORT: port, INERTIA_SSR: 'true', ARTISAN_GENERATED_DIR: staging },
  stdio: 'inherit',
})
try {
  await ready(origin + '/api/versions', app)
  await ready('http://127.0.0.1:13714/health', ssr)
  let index = 0
  const workers = await Promise.allSettled(Array.from({ length: 8 }, async () => {
    while (index < routes.length) {
      const route = routes[index++]
      const filename = route.path || 'index'
      const response = await fetch(`${origin}/${route.path}`, { signal: AbortSignal.timeout(30_000) })
      const html = await response.text()
      if (!response.ok || !html.includes('<main ') || !html.includes('rel="canonical"')) {
        throw new Error(`Could not prerender /${route.path}: ${response.status} (missing rendered content or canonical URL)`)
      }
      await write(`html/${filename}.html`, html)
      await write(`negotiated/${filename}.md`, route.markdown(false))
      if (route.svg) {
        await write(`markdown/${filename}.md`, route.markdown(true))
        await write(`og/${filename}.png`, await renderOgPng(route.svg()))
      }
    }
  }))
  for (const worker of workers) if (worker.status === 'rejected') throw worker.reason
  const entries = sitemapEntries(routes)
  const urls = entries.map(({ loc, lastmod, changefreq, priority }) => `  <url><loc>https://artisan.page${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority.toFixed(1)}</priority></url>`)
  await write('sitemap-urls.json', JSON.stringify(entries))
  await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
  await write('robots.txt', 'User-agent: *\nContent-Signal: ai-train=yes, search=yes, ai-input=yes\nAllow: /\nAllow: /og/\nDisallow: /api/\n\nSitemap: https://artisan.page/sitemap.xml\n')
  const previous = `${staging}-previous`
  let backedUp = false
  try {
    await rename(output, previous)
    backedUp = true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  try {
    await rename(staging, output)
  } catch (error) {
    if (backedUp) await rename(previous, output)
    throw error
  }
  if (backedUp) await rm(previous, { recursive: true })
  console.log(`Prerendered ${routes.length} HTML pages, ${routes.length - 1} Markdown/image pairs, and the sitemap.`)
} finally {
  app.kill()
  ssr.kill()
  await rm(staging, { recursive: true, force: true })
}
