<script setup>
import { laravel } from '~/manifest.json'
import seoCommandRoutes from '~/assets/seo-command-routes.json'
import { commandSlug } from '~/utils/command-slug.mjs'
import groupBy from 'lodash.groupby'

const route = useRoute()
const commandName = route.params.command
const commandVersion = route.params.version
const commandData = await import(`../../assets/${commandVersion}.json`)
const allCommands = commandData.default
const command = allCommands.find(command => commandSlug(command.name) === commandName)

if (! command) {
  throw createError({
    statusCode: 404,
    statusMessage: `Command Not Found - ${commandName}`
  })
}

const currentVersion = commandVersion || laravel[0]

const commandLinks = computed(() => {
  return Object.fromEntries(
    Object.entries(
      groupBy(allCommands, (cmd) => {
        return cmd.name.includes(':')
          ? cmd.name.split(':')[0]
          : ''
      })
    ).sort((a, b) => a[0].localeCompare(b[0]))
  )
})

definePageMeta({
  validate: async(route) => {
    return /^[\d\.x]+$/.test(route.params.version) && /^[\w\-]+$/.test(route.params.command)
  }
})

const sanitise = (text, max) => {
  const cleaned = String(text).replace(/\s+/g, ' ').trim()
  if (cleaned.length <= max) return cleaned
  const truncated = cleaned.slice(0, max - 1)
  const lastSpace = truncated.lastIndexOf(' ')
  return (lastSpace > max * 0.6 ? truncated.slice(0, lastSpace) : truncated) + '…'
}

const cleanDescription = sanitise(command.description, 200)
let metaDescription = sanitise(`php artisan ${command.name} — ${cleanDescription} — Laravel ${commandVersion}`, 155)
let socialDescription = sanitise(`${cleanDescription} — Laravel ${commandVersion} Artisan command reference.`, 200)

// Search Console's Pages export, positions 8–20 inclusive. Other versions keep their existing snippets.
if (seoCommandRoutes[commandVersion]?.includes(commandName)) {
  const summaries = {
    'boost:install': 'Set up Laravel Boost guidelines, skills, and MCP for your coding tools.',
    'breeze:install': 'Scaffold authentication with Laravel Breeze. Compare the stack argument and installation flags.',
    'cache:clear': 'Flush the application cache. See the cache store argument and the --tags option.',
    'config:clear': 'Clear cached configuration so Laravel reads your current config files again.',
    'db:seed': 'Populate the database with seed data. Use --class to run a specific seeder or --database to select a connection.',
    'install:api': 'Create API routes and install Laravel Sanctum, or choose Passport with --passport.',
    'key:generate': 'Generate a Laravel application key (APP_KEY). Use --show to print it without changing files.',
    'livewire:configure-s3-upload-cleanup': 'Set up S3 to delete temporary Livewire uploads older than 24 hours.',
    'make:controller': 'Generate a controller class. See --resource, --api, and --invokable for different controller types.',
    migrate: 'Run pending database migrations. See --path, --pretend to preview SQL, and --force for production.',
    'migrate:fresh': 'Drop all tables and rerun the migrations. Use --seed to repopulate the database afterward.',
    'migrate:rollback': 'Roll back the last batch of migrations. Use --step to control how many migrations are reverted.',
    'migrate:status': 'Check which database migrations have run and which are still pending.',
    'optimize:clear': 'Remove cached bootstrap files and clear Laravel caches with a single command.',
    'queue:restart': 'Gracefully restart Laravel queue workers after they finish their current jobs.',
    'queue:work': 'Run a queue worker. Set --queue to select queues, --tries for attempts, and --timeout for job time limits.',
    'route:clear': 'Remove the cached route file so Laravel loads your current route definitions.',
    'route:list': 'List registered routes and filter by HTTP method, route name, or URI path.',
    'schedule:clear-cache': 'Clear cached scheduler mutexes to release stuck scheduled-task locks.',
    'schedule:list': 'List scheduled tasks and their next run times. Sort by next run or choose a timezone.',
    serve: 'Start Laravel’s local PHP development server. Set the bind address with --host and the port with --port.',
    'storage:link': 'Create the public/storage symlink to storage/app/public so uploaded files can be served publicly.',
    tinker: 'Open Laravel’s interactive PHP shell to try application code and work with Eloquent models.',
    'wayfinder:generate': 'Generate typed route and controller action helpers for JavaScript and TypeScript.',
  }
  const summary = summaries[command.name] ?? cleanDescription.replace(/\.?$/, '.')
  const reference = ['syntax', command.arguments.length && 'arguments', command.options.length && 'options'].filter(Boolean)
  const usage = ` See ${new Intl.ListFormat('en', { type: 'conjunction' }).format(reference)}.`
  const base = `php artisan ${command.name} in Laravel ${commandVersion}: ${summary}`
  metaDescription = base.length + usage.length <= 155 && !summaries[command.name]
    ? base + usage
    : sanitise(base, 155)
  socialDescription = metaDescription
}

const ogImageUrl = `https://artisan.page/og/${commandVersion}/${commandName}.png`

useHead({
  link: [
    {
      rel: 'canonical',
      href: `https://artisan.page${route.path}`,
    },
  ],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://artisan.page',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: `Laravel ${commandVersion}`,
            item: `https://artisan.page/${commandVersion}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: command.name,
            item: `https://artisan.page/${commandVersion}/${commandName}`,
          },
        ],
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: `php artisan ${command.name}`,
        description: cleanDescription,
        url: `https://artisan.page/${commandVersion}/${commandName}`,
        inLanguage: 'en',
        proficiencyLevel: 'Beginner',
        keywords: ['Laravel', 'Artisan', `Laravel ${commandVersion}`, command.name, `php artisan ${command.name}`],
        articleSection: `Laravel ${commandVersion}`,
        about: {
          '@type': 'SoftwareApplication',
          name: 'Laravel',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Cross-platform',
        },
        isPartOf: {
          '@type': 'WebSite',
          name: 'Artisan.page',
          url: 'https://artisan.page',
        },
      }),
    },
  ],
})

useSeoMeta({
  title: `php artisan ${command.name} — Laravel ${commandVersion}`,
  titleTemplate: null,

  description: metaDescription,
  ogTitle: `php artisan ${command.name} — Laravel ${commandVersion}`,
  ogDescription: socialDescription,
  ogImage: ogImageUrl,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogUrl: `https://artisan.page/${commandVersion}/${commandName}`,
  twitterTitle: `php artisan ${command.name} — Laravel ${commandVersion}`,
  twitterDescription: socialDescription,
  twitterImage: ogImageUrl,
})

const sponsorClick = () => {
  if (typeof window.fathom !== 'undefined') {
    window.fathom.trackGoal('L3DZXKHP', 0)
  }
}
</script>

<template>
  <div class="flex flex-col md:flex-row h-screen overflow-hidden bg-white dark:bg-gray-950">
    <!-- Mobile Header -->
    <MobileHeader
      :command-name="command.name"
      :version="currentVersion"
      :commands="allCommands"
    />

    <!-- Desktop Sidebar -->
    <aside class="hidden md:flex md:flex-col md:w-[280px] border-r border-gray-200 dark:border-gray-800 h-full shrink-0">
      <!-- Logo + Version -->
      <div class="flex items-center justify-between px-3 pt-3 pb-2">
        <NuxtLink href="/">
          <LogoIcon id="cmd-sidebar-logo" class="h-[30px] w-auto" />
          <span class="sr-only">Artisan.page</span>
        </NuxtLink>
        <VersionPicker />
      </div>

      <!-- Command List -->
      <nav class="flex-1 overflow-y-auto sidebar-scroll px-5 pb-4">
        <div v-for="(group, groupName) in commandLinks" :key="groupName">
          <h3 class="font-sans font-medium text-[13px] text-gray-950 dark:text-gray-400 py-2.5 leading-4">
            {{ groupName || 'artisan' }}
          </h3>
          <div class="pl-3 pb-4">
            <CommandLink
              v-for="cmd in group"
              :key="cmd.name"
              :command="cmd"
              :active="cmd.name === command.name"
              :href="`/${commandVersion}/${commandSlug(cmd.name)}`"
            />
          </div>
        </div>
      </nav>

      <!-- Footer -->
      <div class="border-t border-gray-200 dark:border-gray-800 flex items-center justify-between px-3 py-4">
        <a
          href="https://github.com/sponsors/jbrooksuk"
          title="Sponsor James Brooks"
          @click="sponsorClick"
          target="_blank"
          rel="noopener noreferrer"
          class="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-artisan-accent bg-artisan-accent/10 ring-1 ring-inset ring-artisan-accent/20 hover:bg-artisan-accent/20 hover:ring-artisan-accent/40 dark:bg-artisan-accent/10 dark:hover:bg-artisan-accent/25 transition-colors duration-150"
        >
          <svg class="h-3 w-3 fill-current transition-transform duration-150 group-hover:scale-110" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 21s-7-4.35-9.5-9.35C1 8 3 4.5 6.5 4.5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3 3.5 0 5.5 3.5 4 7.15C19 16.65 12 21 12 21z" />
          </svg>
          Sponsor @jbrooksuk
        </a>
        <ThemePicker />
      </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 overflow-y-auto">
      <!-- Page Header -->
      <div class="hidden md:block border-b border-gray-200/80 dark:border-gray-800/80 bg-gradient-to-b from-gray-50/50 to-transparent dark:from-gray-900/30 dark:to-transparent">
        <div class="flex items-center justify-between px-4 md:px-8 py-5 max-w-3xl mx-auto w-full">
          <div class="flex items-center gap-3">
            <NuxtLink href="/">
              <LogoIcon id="cmd-header-logo" class="h-8 w-auto" />
            </NuxtLink>
            <div>
              <h1 class="font-sans font-semibold text-gray-950 dark:text-gray-200 text-base leading-tight">
                <NuxtLink href="/">Artisan.page</NuxtLink>
              </h1>
              <span class="text-[11px] text-gray-500 dark:text-gray-500 leading-tight">The Laravel Artisan cheatsheet</span>
            </div>
          </div>
          <div class="flex items-center gap-5">
            <a
              href="https://github.com/sponsors/jbrooksuk"
              @click="sponsorClick"
              target="_blank"
              rel="noopener noreferrer"
              class="text-artisan-accent text-xs hover:underline decoration-artisan-accent/40"
            >
              Sponsor ↗
            </a>
            <a
              href="https://github.com/jbrooksuk/artisan.page"
              target="_blank"
              rel="noopener noreferrer"
              class="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
              title="GitHub"
            >
              <svg class="size-4" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>
            </a>
          </div>
        </div>
      </div>

      <Command :command="command" :version="commandVersion" :extended="true" />

      <div class="px-4 md:px-8 py-6 max-w-3xl mx-auto w-full">
        <Carbon />
      </div>
    </main>

    <!-- Mobile Footer -->
    <div class="md:hidden border-t border-gray-200 dark:border-gray-800 flex items-center justify-between px-3 py-4 bg-white dark:bg-gray-950">
      <a
        href="https://github.com/sponsors/jbrooksuk"
        title="Sponsor James Brooks"
        @click="sponsorClick"
        target="_blank"
        rel="noopener noreferrer"
        class="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-artisan-accent bg-artisan-accent/10 ring-1 ring-inset ring-artisan-accent/20 hover:bg-artisan-accent/20 hover:ring-artisan-accent/40 dark:bg-artisan-accent/10 dark:hover:bg-artisan-accent/25 transition-colors duration-150"
      >
        <svg class="h-3 w-3 fill-current transition-transform duration-150 group-hover:scale-110" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 21s-7-4.35-9.5-9.35C1 8 3 4.5 6.5 4.5c2 0 3.5 1 5.5 3 2-2 3.5-3 5.5-3 3.5 0 5.5 3.5 4 7.15C19 16.65 12 21 12 21z" />
        </svg>
        Sponsor @jbrooksuk
      </a>
      <ThemePicker />
    </div>
  </div>
</template>
