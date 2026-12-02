<script setup>
import { useHead, useSeoMeta } from '@unhead/vue'

const { version, commands: allCommands, home } = defineProps({ version: String, commands: Array, home: Boolean })
const canonical = home ? 'https://artisan.page' : `https://artisan.page/${version}`
const homeDescription = `The Laravel ${version} Artisan cheatsheet. Discover Laravel ${version} php artisan commands.`

useHead({
  link: [
    {
      rel: 'canonical',
      href: home ? `${canonical}/` : canonical,
    },
  ],
  script: home ? [] : [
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
            name: `Laravel ${version}`,
            item: `https://artisan.page/${version}`,
          },
        ],
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Laravel ${version} Artisan Commands`,
        description: `Complete list of php artisan commands for Laravel ${version}`,
        numberOfItems: allCommands.length,
        itemListElement: allCommands.map((cmd, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: `php artisan ${cmd.name}`,
          url: `https://artisan.page/${version}/${cmd.name.replace(':', '')}`,
        })),
      }),
    },
  ],
})

const ogImageUrl = home ? 'https://artisan.page/og.png' : `https://artisan.page/og/${version}.png`

useSeoMeta({
  title: version,
  titleTemplate: 'Laravel v%s - The Laravel Artisan Cheatsheet',

  description: home ? homeDescription : `The Laravel ${version} Artisan cheatsheet — browse and search ${allCommands.length} php artisan commands.`,
  ogTitle: `Laravel ${version} Artisan Cheatsheet - artisan.page`,
  ogDescription: home ? homeDescription : `Browse ${allCommands.length} php artisan commands for Laravel ${version}.`,
  ogImage: ogImageUrl,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogUrl: canonical,
  twitterTitle: `Laravel ${version} Artisan Cheatsheet - artisan.page`,
  twitterDescription: home ? homeDescription : `Browse ${allCommands.length} php artisan commands for Laravel ${version}.`,
  twitterImage: ogImageUrl,
})
</script>

<template>
  <ArtisanBrowser :key="version" :version="version" :initial-commands="allCommands" />
</template>
