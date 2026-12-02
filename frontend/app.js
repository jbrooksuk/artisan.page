import '~/assets/css/main.css'
import { createInertiaApp } from '@inertiajs/vue3'
import { createHead } from '@unhead/vue/client'
import { createApp, createSSRApp, h } from 'vue'
import { AppLayout, configure, resolve } from './pages.js'

createInertiaApp({
  resolve,
  serverHead: true,
  setup({ el, App, props, plugin }) {
    const create = el.hasAttribute('data-server-rendered') ? createSSRApp : createApp
    configure(create({ render: () => h(AppLayout, null, () => h(App, props)) }), plugin, createHead()).mount(el)
  },
})
