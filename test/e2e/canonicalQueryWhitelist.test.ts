import { createResolver } from '@nuxt/kit'
import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { load } from 'cheerio'
import { describe, expect, it } from 'vitest'

const { resolve } = createResolver(import.meta.url)

await setup({
  rootDir: resolve('../fixtures/social-tags'),
})

async function canonical(path: string) {
  return load(await $fetch<string>(path))('link[rel="canonical"]').attr('href')
}

describe('default canonicalQueryWhitelist', () => {
  it.each([
    '/products?sort=price',
    '/products?filter=red',
    '/products?sort=price&filter=red',
  ])('drops sort and filter variants: %s', async (path) => {
    expect(await canonical(path)).toBe('https://example.com/products')
  }, 30_000)

  it.each([
    ['/products?page=2', 'https://example.com/products?page=2'],
    ['/products?q=x', 'https://example.com/products?q=x'],
    ['/products?search=x', 'https://example.com/products?search=x'],
    ['/products?category=a', 'https://example.com/products?category=a'],
    ['/products?tag=a', 'https://example.com/products?tag=a'],
  ])('keeps the remaining default params: %s', async (path, expected) => {
    expect(await canonical(path)).toBe(expected)
  }, 30_000)

  it('keeps page and drops sort in the same URL', async () => {
    expect(await canonical('/products?page=2&sort=price')).toBe('https://example.com/products?page=2')
  }, 30_000)
})
