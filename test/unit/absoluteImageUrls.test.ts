import { describe, expect, it, vi } from 'vitest'

const { defineNuxtPluginMock, injectHeadMock } = vi.hoisted(() => ({
  defineNuxtPluginMock: vi.fn((plugin: any) => plugin),
  injectHeadMock: vi.fn(),
}))

vi.mock('nuxt/app', () => ({
  defineNuxtPlugin: defineNuxtPluginMock,
  injectHead: injectHeadMock,
  useError: () => ({ value: null }),
}))
vi.mock('#site-config/app/composables/utils', () => ({
  createSitePathResolver: () => (path: string) => `https://example.com${path}`,
}))

async function registerPlugin() {
  const { default: absoluteImageUrlsPlugin } = await import('../../src/runtime/app/plugins/1.absoluteImageUrls.server')
  const use = vi.fn()
  injectHeadMock.mockReturnValue({ use })
  absoluteImageUrlsPlugin.setup!({} as any)
  const hook = use.mock.calls[0]![0].hooks['tags:resolve'] as (ctx: { tags: any[] }) => unknown
  return hook
}

describe('absoluteImageUrls tags:resolve', () => {
  it('converts relative og:image to an absolute URL', async () => {
    const handler = await registerPlugin()
    const tag = { tag: 'meta', props: { property: 'og:image', content: '/image.png' } }
    handler({ tags: [tag] })
    expect(tag.props.content).toBe('https://example.com/image.png')
  })

  it.each([
    'og:image:secure_url',
    'og:video',
    'og:video:url',
    'og:video:secure_url',
    'og:audio',
    'og:audio:url',
    'og:audio:secure_url',
  ])('converts relative %s to an absolute URL', async (property) => {
    const handler = await registerPlugin()
    const tag = { tag: 'meta', props: { property, content: '/media/preview.mp4' } }
    handler({ tags: [tag] })
    expect(tag.props.content).toBe('https://example.com/media/preview.mp4')
  })

  it('leaves non-URL media tags alone', async () => {
    const handler = await registerPlugin()
    const tag = { tag: 'meta', props: { property: 'og:video:type', content: 'video/mp4' } }
    handler({ tags: [tag] })
    expect(tag.props.content).toBe('video/mp4')
  })

  it('leaves absolute media URLs alone', async () => {
    const handler = await registerPlugin()
    const tag = { tag: 'meta', props: { property: 'og:video', content: 'https://cdn.example.org/preview.mp4' } }
    handler({ tags: [tag] })
    expect(tag.props.content).toBe('https://cdn.example.org/preview.mp4')
  })

  it('returns synchronously so Unhead does not warn about an ignored promise (#138)', async () => {
    const handler = await registerPlugin()
    const result = handler({ tags: [{ tag: 'meta', props: { property: 'og:image', content: '/image.png' } }] })
    expect(result).toBeUndefined()
  })

  it('does not emit dev warnings outside dev mode', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const handler = await registerPlugin()
      handler({
        tags: [
          { tag: 'meta', props: { property: 'og:image', content: 'https://example.com/logo.svg' } },
          { tag: 'meta', props: { name: 'twitter:image', content: '/card.avif' } },
        ],
      })
      expect(warnSpy).not.toHaveBeenCalled()
    }
    finally {
      warnSpy.mockRestore()
    }
  })
})
