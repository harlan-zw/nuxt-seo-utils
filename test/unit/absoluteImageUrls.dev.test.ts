import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  defineNuxtPluginMock: vi.fn((plugin: any) => plugin),
  injectHeadMock: vi.fn(),
  siteOrigin: 'https://example.com',
}))

vi.mock('nuxt/app', () => ({
  defineNuxtPlugin: state.defineNuxtPluginMock,
  injectHead: state.injectHeadMock,
  useError: () => ({ value: null }),
}))

vi.mock('#site-config/app/composables/utils', () => ({
  createSitePathResolver: () => (path: string) => state.siteOrigin ? `${state.siteOrigin}${path}` : path,
}))

async function registerPlugin() {
  vi.resetModules()
  const { default: absoluteImageUrlsPlugin } = await import('../../src/runtime/app/plugins/1.absoluteImageUrls.server')
  const use = vi.fn()
  state.injectHeadMock.mockReturnValue({ use })
  absoluteImageUrlsPlugin.setup!({} as any)
  return use.mock.calls[0]![0].hooks['tags:resolve'] as (ctx: { tags: any[] }) => unknown
}

describe('absoluteImageUrls dev warnings', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    state.siteOrigin = 'https://example.com'
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warnSpy.mockRestore()
  })

  it.each([
    [{ property: 'og:image', content: 'https://example.com/logo.svg' }, 'SVG'],
    [{ property: 'og:image', content: '/banner.avif?w=1200#top' }, 'AVIF'],
    [{ name: 'twitter:image', content: 'https://example.com/card.SVG?v=1' }, 'SVG'],
    [{ name: 'twitter:image:src', content: '/card.avif' }, 'AVIF'],
  ])('warns once per URL for unsupported social image format (%j)', async (props, format) => {
    const handler = await registerPlugin()
    handler({ tags: [{ tag: 'meta', props: { ...props } }] })
    handler({ tags: [{ tag: 'meta', props: { ...props } }] })

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0]![0]).toContain(format)
  })

  it('warns once per URL when a social image remains relative after resolution', async () => {
    state.siteOrigin = ''
    const handler = await registerPlugin()
    handler({ tags: [{ tag: 'meta', props: { property: 'og:image', content: '/og.png' } }] })
    handler({ tags: [{ tag: 'meta', props: { name: 'twitter:image', content: '/og.png' } }] })

    expect(warnSpy).toHaveBeenCalledTimes(1)
    expect(warnSpy.mock.calls[0]![0]).toContain('/og.png')
    expect(warnSpy.mock.calls[0]![0]).toContain('site.url')
  })

  it('does not warn for valid resolved or absolute PNG/JPEG/WebP social images', async () => {
    const handler = await registerPlugin()
    handler({
      tags: [
        { tag: 'meta', props: { property: 'og:image', content: '/og.png' } },
        { tag: 'meta', props: { name: 'twitter:image', content: 'https://cdn.example.com/card.webp?v=2' } },
        { tag: 'meta', props: { property: 'og:video', content: '/video.mp4' } },
      ],
    })

    expect(warnSpy).not.toHaveBeenCalled()
  })
})
