import { createResolver } from '@nuxt/kit'
import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { load } from 'cheerio'
import { expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

await setup({
  rootDir: resolve('../fixtures/social-tags'),
  nuxtConfig: {
    seo: { canonicalQueryWhitelist: ['sort'] },
  },
})

async function canonical(path: string) {
  return load(await $fetch<string>(path))('link[rel="canonical"]').attr('href')
}

it('replaces the default list with a user canonicalQueryWhitelist', async () => {
  expect(await canonical('/products?sort=price')).toBe('https://example.com/products?sort=price')
  expect(await canonical('/products?page=2')).toBe('https://example.com/products')
}, 60_000)
