<script setup>
const route = useRoute()
const title = 'Laravel Artisan Commands List & Cheat Sheet'
const description = 'Search the PHP Artisan command list by Laravel version. Find the syntax, options, and arguments for migrations, queues, caching, and more.'

useHead({
  link: [
    {
      rel: 'canonical',
      href: `https://artisan.page${route.path}`,
    },
  ],
})

useSeoMeta({
  title,
  titleTemplate: null,

  description,
  ogTitle: title,
  ogDescription: description,
  ogUrl: 'https://artisan.page',
  twitterTitle: title,
  twitterDescription: description,
})
</script>

<template>
  <ArtisanBrowser />
</template>
