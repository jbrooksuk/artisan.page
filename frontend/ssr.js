import { createInertiaApp } from '@inertiajs/vue3'
import createServer from '@inertiajs/vue3/server'
import { createHead, renderSSRHead } from '@unhead/vue/server'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { AppLayout, configure, resolve } from './pages.js'

createServer(async (page) => {
  const head = createHead({ disableDefaults: true })
  const response = await createInertiaApp({
    page,
    resolve,
    render: renderToString,
    setup({ App, props, plugin }) {
      return configure(createSSRApp({ render: () => h(AppLayout, null, () => h(App, props)) }), plugin, head)
    },
  })
  return { ...response, head: [...(await renderSSRHead(head)).headTags.split('\n'), ...response.head] }
}, { host: '127.0.0.1', port: 13714 })
