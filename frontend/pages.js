import Browse from '~/pages/[version]/index.vue'
import Command from '~/pages/[version]/[command].vue'
import Error from '~/error.vue'
import AppLayout from '~/layouts/default.vue'
import ClientOnly from './ClientOnly.vue'
import { Link } from '@inertiajs/vue3'
import { h } from 'vue'

export const resolve = (name) => ({ Browse, Command, Error })[name]

export function configure(app, plugin, head) {
  const PageLink = ({ to, ...attrs }, { slots }) => h(Link, { ...attrs, href: to ?? attrs.href }, slots)
  return app.use(plugin).use(head).component('NuxtLink', PageLink).component('ClientOnly', ClientOnly)
}

export { AppLayout }
