import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'

const FONT_SOURCES = [
  { url: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/dmsans/DMSans%5Bopsz%2Cwght%5D.ttf', filename: 'DMSans.ttf' },
  { url: 'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf', filename: 'JetBrainsMono.ttf' },
]

const FONT_DIR = join(tmpdir(), 'artisan-og-fonts')
let fontFilesPromise

function loadFontFiles() {
  if (!fontFilesPromise) {
    fontFilesPromise = (async () => {
      if (!existsSync(FONT_DIR)) mkdirSync(FONT_DIR, { recursive: true })
      return Promise.all(FONT_SOURCES.map(async ({ url, filename }) => {
        const path = join(FONT_DIR, filename)
        if (existsSync(path)) return path
        const res = await fetch(url)
        if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
        writeFileSync(path, Buffer.from(await res.arrayBuffer()))
        return path
      }))
    })().catch((err) => {
      fontFilesPromise = undefined
      throw err
    })
  }
  return fontFilesPromise
}

export const versionMap = {
  '13.x': () => import('~/assets/13.x.json'),
  '12.x': () => import('~/assets/12.x.json'),
  '11.x': () => import('~/assets/11.x.json'),
  '10.x': () => import('~/assets/10.x.json'),
  '9.x': () => import('~/assets/9.x.json'),
  '8.x': () => import('~/assets/8.x.json'),
  '7.x': () => import('~/assets/7.x.json'),
  '6.x': () => import('~/assets/6.x.json'),
  '5.x': () => import('~/assets/5.x.json'),
}

export async function loadCommandsFor(version) {
  const loader = versionMap[version]
  if (!loader) return null
  const { default: commands } = await loader()
  return commands
}

export async function renderOgPng(svg) {
  const fontFiles = await loadFontFiles()

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: 'DM Sans',
    },
  })

  return resvg.render().asPng()
}

export const SHARED_DEFS = `
  <defs>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#BB2926" />
      <stop offset="100%" stop-color="#F26763" />
    </linearGradient>
    <linearGradient id="logo-a" x1="56" y1="58" x2="86" y2="58" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#7a1b18" />
      <stop offset="1" stop-color="#bb2926" />
    </linearGradient>
    <linearGradient id="logo-b" x1="28" y1="83" x2="86" y2="83" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#7a1b18" />
      <stop offset="1" stop-color="#471413" />
    </linearGradient>
    <linearGradient id="logo-c" x1="-13" y1="119" x2="42" y2="63" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ef3931" />
      <stop offset="1" stop-color="#bb2926" />
    </linearGradient>
    <linearGradient id="logo-d" x1="50" y1="37" x2="35" y2="12" xlink:href="#logo-c" />
    <linearGradient id="logo-e" x1="-14" y1="75" x2="28" y2="50" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#f2706d" />
      <stop offset="0.03" stop-color="#f26c69" />
      <stop offset="0.25" stop-color="#f15650" />
      <stop offset="0.47" stop-color="#f0463f" />
      <stop offset="0.71" stop-color="#ef3c34" />
      <stop offset="1" stop-color="#ef3931" />
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="#161616" />
  <rect width="1200" height="4" fill="url(#accent)" />

  <g transform="translate(80, 52) scale(0.32)">
    <path fill="url(#logo-a)" d="M86,116.79,57,100.18V0L86,16.61Z" />
    <path fill="url(#logo-b)" d="M57,100.18,28.48,83,57,66.42,86,83Z" />
    <path fill="url(#logo-c)" d="M28.48,150,0,133.39V33.21L28.48,49.82V150" />
    <path fill="url(#logo-d)" d="M57,0,86,16.61,28.48,49.82,0,33.21Z" />
    <path fill="url(#logo-e)" d="M28.48,83,0,100.74V33.21L28.48,49.82Z" />
    <path fill="#ef3931" d="M57,0,86,16.61,57.16,33.09Z" />
  </g>

  <text x="114" y="80" font-family="DM Sans" font-size="24" fill="#ffffff" font-weight="700">Artisan.page</text>
  <text x="114" y="100" font-family="DM Sans" font-size="13" fill="#6f6f6f">The Laravel Artisan Cheatsheet</text>

  <text x="1110" y="580" font-family="DM Sans" font-size="14" fill="#444444" text-anchor="end">artisan.page</text>
`

export function renderCommandSvg({ command, description, version }) {
  const versionText = version ? `Laravel ${version}` : ''
  const desc = description || 'The Laravel Artisan Cheatsheet'

  return `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  ${SHARED_DEFS}

  <text x="80" y="185" font-family="JetBrains Mono" font-size="40" fill="#d3403e" font-weight="700">${escapeXml(command)}</text>
  <text x="80" y="225" font-family="DM Sans" font-size="20" fill="#999999">${escapeXml(truncate(desc, 90))}</text>

  <rect x="80" y="270" width="1040" height="110" rx="10" fill="#1e1e1e" />
  <text x="100" y="298" font-family="DM Sans" font-size="12" fill="#666666">Terminal</text>
  <text x="100" y="342" font-family="JetBrains Mono" font-size="22">
    <tspan fill="#e8514f">php artisan</tspan><tspan fill="#74d4ff"> ${escapeXml(command)}</tspan>
  </text>

  ${versionText ? `<text x="80" y="440" font-family="DM Sans" font-size="16" fill="#d3403e" font-weight="500">${escapeXml(versionText)}</text>` : ''}
</svg>`
}

export function renderVersionSvg({ version, count }) {
  const heading = version ? `Laravel ${version}` : 'Laravel'
  const subheading = count ? `${count} Artisan commands` : 'Artisan command reference'

  return `
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  ${SHARED_DEFS}

  <text x="80" y="260" font-family="DM Sans" font-size="84" fill="#ffffff" font-weight="700">${escapeXml(heading)}</text>
  <text x="80" y="310" font-family="DM Sans" font-size="28" fill="#d3403e" font-weight="500">${escapeXml(subheading)}</text>

  <rect x="80" y="360" width="1040" height="110" rx="10" fill="#1e1e1e" />
  <text x="100" y="388" font-family="DM Sans" font-size="12" fill="#666666">Terminal</text>
  <text x="100" y="432" font-family="JetBrains Mono" font-size="22">
    <tspan fill="#e8514f">php artisan</tspan><tspan fill="#74d4ff"> list</tspan>
  </text>

  <text x="80" y="525" font-family="DM Sans" font-size="16" fill="#999999">Browse, search, and bookmark every Artisan command.</text>
</svg>`
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function truncate(str, maxLen) {
  if (str.length <= maxLen) return str
  const end = maxLen - 3
  let prefix = str.slice(0, end)
  const lastChar = prefix.charCodeAt(prefix.length - 1)
  const nextChar = str.charCodeAt(end)
  if (lastChar >= 0xD800 && lastChar <= 0xDBFF && nextChar >= 0xDC00 && nextChar <= 0xDFFF) {
    prefix = prefix.slice(0, -1)
  }
  return prefix + '...'
}
