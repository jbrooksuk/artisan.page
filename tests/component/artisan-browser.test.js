// @vitest-environment happy-dom
import { shallowMount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ArtisanBrowser from '~/components/ArtisanBrowser.vue'
import { router } from '@inertiajs/vue3'

vi.mock('@inertiajs/vue3', () => ({ router: { replace: vi.fn() } }))

class IntersectionObserver {
  observe() {}
  disconnect() {}
}

const mountBrowser = (query = {}, hash = '') => {
  const params = new URLSearchParams(query)
  const page = reactive({ url: `/12.x${params.size ? `?${params}` : ''}${hash}` })
  history.replaceState(null, '', page.url)
  router.replace.mockClear()

  const wrapper = shallowMount(ArtisanBrowser, {
    props: { version: '12.x' },
    global: {
      mocks: {
        $page: page,
      },
    },
  })

  return { page, router, wrapper }
}

describe('ArtisanBrowser search query', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', IntersectionObserver)
  })

  it('restores the search from q when the page loads', () => {
    const { wrapper } = mountBrowser({ q: 'migrate' })

    expect(wrapper.vm.filter).toBe('migrate')
  })

  it('updates q while preserving other query parameters', () => {
    const { router, wrapper } = mountBrowser({ ref: 'docs' }, '#cache-clear')

    wrapper.vm.filterResults(' cache ')

    expect(router.replace).toHaveBeenCalledWith(expect.objectContaining({ url: '/12.x?ref=docs&q=cache#cache-clear' }))
  })

  it('removes q when the search is cleared', () => {
    const { router, wrapper } = mountBrowser({ q: 'cache', ref: 'docs' })

    wrapper.vm.filterResults('')

    expect(router.replace).toHaveBeenCalledWith(expect.objectContaining({ url: '/12.x?ref=docs' }))
  })

  it('tracks q changes from browser navigation', async () => {
    const { page, wrapper } = mountBrowser({ q: 'cache' })

    page.url = '/12.x?q=route'
    await nextTick()

    expect(wrapper.vm.filter).toBe('route')
  })
})

it('places ads after displayed commands 1, 3, 5 and every fifth command thereafter', async () => {
  vi.stubGlobal('IntersectionObserver', IntersectionObserver)
  const { wrapper } = mountBrowser()
  await wrapper.setData({
    commandData: Array.from({ length: 16 }, (_, index) => ({
      name: `command-${String(index + 1).padStart(2, '0')}`,
      description: '',
    })),
  })
  const positions = []
  let commands = 0
  for (const child of wrapper.get('main').element.children) {
    if (child.tagName.toLowerCase() === 'command') commands++
    if (child.querySelector('carbon')) positions.push(commands)
  }
  expect(positions).toEqual([1, 3, 5, 10, 15])
  await wrapper.setData({ commandData: [{ name: 'unique-result', description: '' }], filter: 'unique-result' })
  expect(wrapper.findAll('carbon')).toHaveLength(1)
  wrapper.unmount()
})
