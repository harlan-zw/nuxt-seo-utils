import { createResolver } from '@nuxt/kit'
import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

await setup({
  rootDir: resolve('../fixtures/basic'),
  nuxtConfig: {
    site: {
      url: 'https://example.com',
      name: 'Test Site',
      defaultLocale: 'ja',
    },
    seo: {
      automaticDefaults: false,
    },
  },
})

function htmlLang(html: string) {
  return html.match(/<html[^>]*\slang="([^"]*)"/)?.[1]
}

describe('html lang without automaticDefaults', () => {
  it('applies a page-level useHead lang', async () => {
    expect(htmlLang(await $fetch('/lang-override') as string)).toBe('fr')
  }, 30_000)
})
