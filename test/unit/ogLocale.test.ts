import { describe, expect, it } from 'vitest'
import { toOgLocale } from '../../src/runtime/shared/ogLocale'

// https://ogp.me/ defines og:locale as `language_TERRITORY`.
describe('toOgLocale', () => {
  it.each([
    ['en-US', 'en_US'],
    ['en_US', 'en_US'],
    ['en-us', 'en_US'],
    ['zh-Hant-TW', 'zh_TW'],
    ['sr-Latn-RS', 'sr_RS'],
    ['es-419', 'es_419'],
    ['de-DE-u-co-phonebk', 'de_DE'],
  ])('converts %s to %s', (locale, expected) => {
    expect(toOgLocale(locale)).toBe(expected)
  })

  it.each(['en', 'sr-Latn', 'zh-Hant', '', 'not a locale', 'en-'])('omits %j, which has no territory', (locale) => {
    expect(toOgLocale(locale)).toBe(false)
  })
})
