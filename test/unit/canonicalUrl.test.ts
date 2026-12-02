import { afterEach, describe, expect, it, vi } from 'vitest'
import { normaliseCanonicalUrl, resolveCanonicalUrl } from '../../src/runtime/shared/canonicalUrl'

const nativeToLocaleLowerCase = String.prototype.toLocaleLowerCase

describe('normaliseCanonicalUrl', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lowercases the host without locale rules', () => {
    // Turkish maps I to dotless ı. A host with ı is a different host.
    expect(normaliseCanonicalUrl('https://EXAMPLE.IO/Iletisim', { lowercase: true, locale: 'tr-TR' }))
      .toBe(`https://example.io/${'Iletisim'.toLocaleLowerCase('tr-TR')}`)
  })

  it('keeps the query and the hash as authored', () => {
    expect(normaliseCanonicalUrl('https://example.com/Search?Q=Foo#Top', { lowercase: true, locale: 'en' }))
      .toBe('https://example.com/search?Q=Foo#Top')
  })

  it('lowercases a relative path', () => {
    expect(normaliseCanonicalUrl('/Blog/My-Post?Page=2', { lowercase: true, locale: 'en' }))
      .toBe('/blog/my-post?Page=2')
  })

  it('ignores the runtime default locale when no locale is set', () => {
    // Simulate a runtime whose default locale is Turkish, such as a Turkish browser.
    vi.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(function (this: string, locales?: Intl.LocalesArgument) {
      return nativeToLocaleLowerCase.call(this, locales ?? 'tr-TR')
    })
    expect(normaliseCanonicalUrl('https://example.com/Iletisim', { lowercase: true }))
      .toBe('https://example.com/iletisim')
  })

  it('lowercases percent-encoded non-ASCII letters', () => {
    // /CAFÉ and /café are the same page, so they need the same canonical
    expect(normaliseCanonicalUrl('https://example.com/CAF%C3%89', { lowercase: true, locale: 'fr-FR' }))
      .toBe('https://example.com/caf%c3%a9')
    expect(normaliseCanonicalUrl('https://example.com/caf%C3%A9', { lowercase: true, locale: 'fr-FR' }))
      .toBe('https://example.com/caf%c3%a9')
  })

  it('applies locale rules to percent-encoded letters', () => {
    // Turkish İ (%C4%B0) lowercases to a plain i
    expect(normaliseCanonicalUrl('https://example.com/%C4%B0STANBUL', { lowercase: true, locale: 'tr-TR' }))
      .toBe('https://example.com/istanbul')
  })

  it('keeps ASCII escapes and invalid UTF-8 escaped', () => {
    expect(normaliseCanonicalUrl('https://example.com/A%2FB/%C3', { lowercase: true, locale: 'en' }))
      .toBe('https://example.com/a%2fb/%c3')
  })

  it('keeps the URL when lowercase is off', () => {
    expect(normaliseCanonicalUrl('https://EXAMPLE.com/Blog?Q=A', { lowercase: false }))
      .toBe('https://EXAMPLE.com/Blog?Q=A')
  })
})

describe('resolveCanonicalUrl', () => {
  it('keeps whitelisted query values as authored', () => {
    expect(resolveCanonicalUrl('https://example.com/Blog', { Page: 'A', utm: 'x' }, { lowercase: true, locale: 'en', queryWhitelist: ['Page'] }))
      .toBe('https://example.com/blog?Page=A')
  })
})
