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
      defaultLocale: 'zh-Hant-TW',
    },
    modules: [
      resolve('../../src/module'),
    ],
  },
})

// https://ogp.me/ defines og:locale as `language_TERRITORY`.
describe('og:locale from a locale with a script subtag', () => {
  it('drops the script subtag', async () => {
    const html = await $fetch<string>('/')

    expect(html).toContain('<meta property="og:locale" content="zh_TW">')
  }, 30_000)
})
