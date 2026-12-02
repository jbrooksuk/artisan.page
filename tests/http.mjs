import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import manifest from '../manifest.json' with { type: 'json' }

const origin = process.argv[2] || 'http://127.0.0.1:3000'
const latest = manifest.laravel[0]
const path = `/${latest}/makemodel`

async function request(path, type, options = {}, status = 200) {
  const response = await fetch(`${origin}${path}`, options)
  assert.equal(response.status, status, path)
  if (type) assert.equal(response.headers.get('content-type').split(';')[0], type, path)
  return response
}

const home = await request('/', 'text/html')
assert.match(home.headers.get('link'), /rel="api-catalog"/)
const html = await request(path, 'text/html', { headers: { Accept: 'text/html,text/markdown;q=0.2' } })
assert.match(html.headers.get('vary'), /accept/i)
assert.match(html.headers.get('vary'), /x-inertia/i)
const body = await html.text()
assert.equal(body, await readFile(`storage/generated/html${path}.html`, 'utf8'))
assert.match(body, /<main\b/)
assert.match(body, /<title[^>]*>php artisan make:model — Laravel/)
assert.equal((body.match(/<title\b/g) || []).length, 1)
assert.match(body, new RegExp(`rel="canonical" href="https://artisan.page${path}"`))

const page = JSON.parse(/<script data-page="app" type="application\/json">(.*?)<\/script>/s.exec(body)[1])
const inertia = await request(path, 'application/json', { headers: { 'X-Inertia': 'true', 'X-Inertia-Version': page.version, Accept: 'text/markdown' } })
assert.equal(inertia.headers.get('x-inertia'), 'true')
assert.match(inertia.headers.get('cache-control'), /no-store/)
assert.match(inertia.headers.get('vary'), /accept/i)
assert.equal((await inertia.json()).props.command.name, 'make:model')

const markdown = await request(path, 'text/markdown', { headers: { Accept: 'text/html;q=0.2,text/markdown;q=0.9' } })
assert.ok(Number(markdown.headers.get('x-markdown-tokens')) > 0)
assert.match(await markdown.text(), /^# `php artisan make:model`/)
assert.match(await (await request(`/${latest}.md`, 'text/markdown')).text(), new RegExp(`${path}\\.md`))
assert.match(await (await request(`/${latest}/`, 'text/markdown', { headers: { Accept: 'text/markdown,text/html' } })).text(), new RegExp(`${path}\\)`))
assert.equal(await (await request(`${path}.md`, 'text/markdown', { method: 'HEAD' })).text(), '')
await request(path, 'text/html', { headers: { Accept: 'text/markdown;q=0' } })
await request('/99.x', 'text/html', {}, 404)
await request(`/${latest}/no-such-command`, 'text/html', {}, 404)

assert.deepEqual(await (await request('/api/versions', 'application/json')).json(), manifest.laravel)
assert.deepEqual(await (await request('/api/packages', 'application/json')).json(), manifest.packages.map((p) => p.split(':')[0]))
assert.deepEqual(await (await request('/api/latest/packages', 'application/json')).json(), manifest.configuration[latest].map((p) => p.split(':')[0]))
const commandsFor = async (version) => JSON.parse(await readFile(`assets/${version}.json`, 'utf8'))
const urls = ['/']
for (const version of manifest.laravel) {
  const commands = await commandsFor(version)
  assert.deepEqual(await (await request(`/api/${version}`, 'application/json')).json(), commands)
  urls.push(`/${version}`, ...commands.map(({ name }) => `/${version}/${name.replace(':', '')}`))
}
const latestCommands = await commandsFor(latest)
assert.deepEqual(await (await request('/api/latest', 'application/json')).json(), latestCommands)
assert.deepEqual(await (await request('/api/latest/laravel/horizon', 'application/json')).json(), latestCommands.filter(({ name }) => name.startsWith('horizon:')))
await request('/api/99.x', 'application/json', {}, 404)
await request('/api/latest/acme/unknown', 'application/json', {}, 404)

const sitemap = await (await request('/sitemap.xml', 'application/xml')).text()
assert.deepEqual([...sitemap.matchAll(/<loc>https:\/\/artisan\.page(.*?)<\/loc>/g)].map((m) => m[1]).sort(), urls.sort())
const entries = await (await request('/api/__sitemap__/urls', 'application/json')).json()
assert.deepEqual(entries.map(({ loc }) => loc).sort(), urls)
assert.ok(entries.find(({ loc }) => loc === `/${latest}`).priority > entries.find(({ loc }) => loc === `/${manifest.laravel.at(-1)}`).priority)
for (const image of [`/og${path}.png`, `/og/${latest}.png`]) {
  const response = await request(image, 'image/png')
  assert.equal(response.headers.has('set-cookie'), false)
  assert.match(response.headers.get('cache-control'), /public/)
  const png = Buffer.from(await response.arrayBuffer())
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
}
await request('/.well-known/api-catalog', 'application/linkset+json')
await request('/.well-known/agent-skills/index.json', 'application/json')
await request('/llms.txt', 'text/plain')
await request('/llms-full.txt', 'text/plain')
await request('/og.png', 'image/png')
assert.equal((await fetch(`${origin}/favicon.ico`)).status, 200)
await request('/sponsors/cachet.svg', 'image/svg+xml')
assert.match(await (await request('/robots.txt', 'text/plain')).text(), /Content-Signal: ai-train=yes, search=yes, ai-input=yes/)
console.log(`HTTP parity checks passed; sitemap contains all ${urls.length} catalog URLs.`)
