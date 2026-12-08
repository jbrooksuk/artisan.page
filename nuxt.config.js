import { readFileSync } from 'node:fs'
import { laravel } from './manifest'
import { commandSlug } from './utils/command-slug.mjs'

const prerenderRoutes = laravel.flatMap((version) => {
  let commands
  try {
    commands = JSON.parse(readFileSync(`./assets/${version}.json`, 'utf-8'))
  } catch (err) {
    console.warn(`[nuxt.config] Skipping Laravel ${version}: assets/${version}.json could not be parsed (${err.message})`)
    return []
  }
  return [
    `/${version}`,
    `/${version}.md`,
    `/og/${version}.png`,
    ...commands.flatMap(({ name }) => {
      const path = `/${version}/${commandSlug(name)}`
      return [path, `${path}.md`, `/og${path}.png`]
    }),
  ]
})

export default defineNuxtConfig({
  ssr: true,

  routeRules: {
    '/': {
      prerender: true,
      headers: {
        Link: '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json", </llms.txt>; rel="service-doc"; type="text/plain"',
      },
    },
    '/.well-known/api-catalog': {
      headers: {
        'Content-Type': 'application/linkset+json',
      },
    },
    '/**': { prerender: true },
    '/api/**': { prerender: false },
  },

  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', ...prerenderRoutes],
    },
  },

  site: {
    url: 'https://artisan.page',
    indexable: true,
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      titleTemplate: 'Laravel v%s - The Laravel Artisan Cheatsheet',
      link: [
        {
          rel: 'icon',
          type: 'image/x-icon',
          href: 'https://artisan.page/favicon.ico',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.bunny.net/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap',
        },
      ],
      script: [
        process.env.NODE_ENV === 'production' && {
          src: 'https://cdn.usefathom.com/script.js',
          'data-site': 'FMUFNTYW',
          'data-canonical': false,
          defer: 'defer',
        },
      ],
    },
  },

  postcss: {
    plugins: {
      'tailwindcss/nesting': {},
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  // Global CSS: https://go.nuxtjs.dev/config-css
  css: ['~/assets/css/main.css'],

  // Plugins to run before rendering page: https://go.nuxtjs.dev/config-plugins
  plugins: [],

  // Modules: https://go.nuxtjs.dev/config-modules
  modules: [
    // https://go.nuxtjs.dev/axios
    // '@nuxtjs/axios',
    // '@nuxtjs/redirect-module',
    '@nuxtjs/tailwindcss',
    '@nuxtjs/color-mode',
    '@nuxtjs/sitemap',
    '@nuxtjs/robots',
    '@nuxtjs/web-vitals',
  ],

  // Axios module configuration: https://go.nuxtjs.dev/config-axios
  axios: {},

  // Build Configuration: https://go.nuxtjs.dev/config-build
  build: {},

  ignore: ['**/.claude/**'],

  watchers: {
    chokidar: {
      ignored: [
        '**/node_modules/**',
        '**/.git/**',
        '**/.nuxt/**',
        '**/.output/**',
        '**/.claude/**',
      ],
    },
  },

  vite: {
    server: {
      watch: {
        ignored: ['**/.claude/**'],
      },
    },
  },

  sitemap: {
    cacheMaxAgeSeconds: 86400, // 24 hours
    sources: [
      '/api/__sitemap__/urls'
    ]
  },

  robots: {
    groups: [
      {
        userAgent: '*',
        allow: ['/', '/og/'],
        disallow: ['/api/'],
      },
    ],
    sitemap: 'https://artisan.page/sitemap.xml',
  },

  colorMode: {
    preference: 'system',
    fallback: 'light',
    hid: 'nuxt-color-mode-script',
    globalName: '__NUXT_COLOR_MODE__',
    componentName: 'ColorScheme',
    classPrefix: '',
    classSuffix: '',
    storageKey: 'nuxt-color-mode',
  },

  compatibilityDate: '2024-10-16',
})
