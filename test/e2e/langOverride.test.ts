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
  },
})

function htmlLang(html: string) {
  return html.match(/<html[^>]*\slang="([^"]*)"/)?.[1]
}

// The i18n guide documents this behaviour. Update it if this changes.
describe('html lang with automaticDefaults', () => {
  it('uses the site config locale', async () => {
    expect(htmlLang(await $fetch('/') as string)).toBe('ja')
  }, 30_000)

  it('keeps the site config locale over a page-level useHead lang', async () => {
    expect(htmlLang(await $fetch('/lang-override') as string)).toBe('ja')
  }, 30_000)

  it('keeps the site config locale over a high tagPriority page lang', async () => {
    expect(htmlLang(await $fetch('/lang-override-priority') as string)).toBe('ja')
  }, 30_000)

  it('applies a page-level useHead lang with a low tagPriority', async () => {
    expect(htmlLang(await $fetch('/lang-override-low') as string)).toBe('fr')
  }, 30_000)
})
