import { describe, expect, it } from 'vitest'
import { collectUserAppHead, formatAppHeadDiagnostic, validateAppHead } from './validateAppHead'

function tags(input: Parameters<typeof validateAppHead>[0]): string[] {
  return validateAppHead(input).map(d => d._tag)
}

describe('locale checks', () => {
  it('flags a non-english lang when no default locale is set', () => {
    const diagnostics = validateAppHead({
      head: { htmlAttrs: { lang: 'fr' } },
    })
    expect(diagnostics).toEqual([
      { _tag: 'LocaleMismatch', level: 'warn', lang: 'fr', defaultLocale: 'en', configured: false },
    ])
    expect(formatAppHeadDiagnostic(diagnostics[0]!)).toContain('defaultLocale: \'fr\'')
  })

  it('flags a lang that disagrees with the configured default locale', () => {
    expect(validateAppHead({
      head: { htmlAttrs: { lang: 'de' } },
      siteConfig: { defaultLocale: 'fr-FR' },
    })).toEqual([
      { _tag: 'LocaleMismatch', level: 'warn', lang: 'de', defaultLocale: 'fr-FR', configured: true },
    ])
  })

  it('accepts a lang that matches the default locale region', () => {
    expect(validateAppHead({
      head: { htmlAttrs: { lang: 'en' } },
      siteConfig: { defaultLocale: 'en-US' },
    })).toEqual([])
  })

  it('flags an underscored html lang', () => {
    expect(validateAppHead({
      head: { htmlAttrs: { lang: 'fr_FR' } },
      siteConfig: { defaultLocale: 'fr-FR' },
    })).toEqual([
      { _tag: 'LangNotBcp47', level: 'warn', lang: 'fr_FR', resolved: 'fr-FR' },
    ])
  })

  it('flags a hyphenated og:locale', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:locale', content: 'fr-FR' }] },
    })).toEqual([
      { _tag: 'OgLocaleNotUnderscored', level: 'warn', content: 'fr-FR', resolved: 'fr_FR' },
    ])
  })

  it('flags a static lang when i18n is installed instead of a mismatch', () => {
    expect(validateAppHead({
      head: { htmlAttrs: { lang: 'fr' } },
      hasI18n: true,
    })).toEqual([
      { _tag: 'StaticLangWithI18n', level: 'warn', lang: 'fr' },
    ])
  })
})

describe('redundant tags', () => {
  it('flags tags that repeat nuxt and module defaults', () => {
    expect(tags({
      head: {
        charset: 'utf-8',
        viewport: 'width=device-width, initial-scale=1',
        meta: [
          { charset: 'utf-8' },
          { name: 'viewport', content: 'width=device-width,  initial-scale=1' },
          { property: 'og:type', content: 'website' },
          { name: 'robots', content: 'index, follow' },
        ],
      },
    })).toEqual(['RedundantTag', 'RedundantTag', 'RedundantTag', 'RedundantTag', 'RedundantTag', 'RedundantTag'])
  })

  it('keeps a viewport that differs from the nuxt default', () => {
    expect(validateAppHead({
      head: { meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }] },
    })).toEqual([])
  })

  it('flags og:site_name that repeats the site name', () => {
    expect(tags({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: { name: 'Acme' },
    })).toEqual(['RedundantTag'])
  })

  it('keeps a matching og:site_name when the module defaults are disabled', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: { name: 'Acme' },
      defaultsActive: false,
    })).toEqual([])
  })

  it('keeps a sole og:site_name when the module defaults are disabled', () => {
    const diagnostics = validateAppHead({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: {},
      defaultsActive: false,
    })
    expect(diagnostics).toEqual([])
    for (const diagnostic of diagnostics) {
      const message = formatAppHeadDiagnostic(diagnostic)
      expect(message).not.toContain('remove the meta tag')
      expect(message).not.toContain('nuxt-seo-utils then sets it')
    }
  })

  it('keeps a disagreeing og:site_name when the module defaults are disabled', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: { name: 'Acme Inc' },
      defaultsActive: false,
    })).toEqual([])
  })

  it('keeps a description that repeats the site config when site config merging is disabled', () => {
    expect(validateAppHead({
      head: { meta: [{ name: 'description', content: 'Acme builds things.' }] },
      siteConfig: { description: 'Acme builds things.' },
      mergeWithSiteConfig: false,
    })).toEqual([])
  })

  it('flags og:site_name that disagrees with the site name', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: { name: 'Acme Inc' },
    })).toEqual([
      { _tag: 'SiteNameMismatch', level: 'warn', head: 'Acme', site: 'Acme Inc' },
    ])
  })

  it('guides to set site.name instead of dropping og:site_name when no site name is set', () => {
    const diagnostics = validateAppHead({
      head: { meta: [{ property: 'og:site_name', content: 'Acme' }] },
      siteConfig: {},
    })
    expect(diagnostics.some(d => d._tag === 'RedundantTag')).toBe(false)
    expect(diagnostics[0]).toMatchObject({ _tag: 'SiteNameMismatch', level: 'warn', head: 'Acme' })
    expect(formatAppHeadDiagnostic(diagnostics[0]!)).toContain('site.name')
  })
})

describe('dead and conflicting tags', () => {
  it('flags a global canonical as an error', () => {
    const diagnostics = validateAppHead({
      head: { link: [{ rel: 'canonical', href: 'https://example.com' }] },
    })
    expect(diagnostics[0]).toMatchObject({ _tag: 'GlobalPageTag', level: 'error', tag: 'link[rel="canonical"]' })
  })

  it('skips module-owned diagnostics when the module defaults are disabled', () => {
    const head = {
      meta: [
        { property: 'og:url', content: 'https://example.com' },
        { property: 'og:type', content: 'website' },
      ],
      link: [{ rel: 'canonical', href: 'https://example.com' }],
    }
    expect(validateAppHead({ head, defaultsActive: false })).toEqual([])
    expect(tags({ head })).toEqual(['GlobalPageTag', 'RedundantTag', 'GlobalPageTag'])
  })

  it('flags a global og:url and hreflang', () => {
    expect(tags({
      head: {
        meta: [{ property: 'og:url', content: 'https://example.com' }],
        link: [{ rel: 'alternate', hreflang: 'fr', href: 'https://example.com/fr' }],
      },
    })).toEqual(['GlobalPageTag', 'GlobalPageTag'])
  })

  it('flags a robots tag when the robots module owns it', () => {
    expect(validateAppHead({
      head: { meta: [{ name: 'robots', content: 'noindex' }] },
      hasRobotsModule: true,
    })).toEqual([
      { _tag: 'RobotsModuleConflict', level: 'warn', content: 'noindex' },
    ])
  })

  it('flags duplicate tags with different content', () => {
    expect(tags({
      head: {
        meta: [
          { name: 'description', content: 'One' },
          { name: 'description', content: 'Two' },
        ],
      },
    })).toEqual(['DuplicateTag'])
  })

  it('ignores duplicate tags with identical content', () => {
    expect(validateAppHead({
      head: {
        meta: [
          { name: 'description', content: 'One' },
          { name: 'description', content: 'One' },
        ],
      },
    })).toEqual([])
  })

  it('accepts duplicate arrayable meta keys that unhead renders as a list', () => {
    expect(validateAppHead({
      head: {
        meta: [
          { property: 'og:image', content: 'https://example.com/a.png' },
          { property: 'og:image', content: 'https://example.com/b.png' },
        ],
      },
    })).toEqual([])
  })

  it('accepts a second theme-color, another arrayable key', () => {
    expect(validateAppHead({
      head: {
        meta: [
          { name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)' },
          { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' },
        ],
      },
    })).toEqual([])
  })

  it('still flags duplicates of keys unhead dedupes', () => {
    expect(tags({
      head: {
        meta: [
          { property: 'og:title', content: 'One' },
          { property: 'og:title', content: 'Two' },
        ],
      },
    })).toEqual(['DuplicateTag'])
  })

  it('flags a meta entry with no identifying key', () => {
    expect(validateAppHead({
      head: { meta: [{ content: 'orphaned' }] },
    })).toEqual([
      { _tag: 'MalformedTag', level: 'warn', index: 0, layered: false },
    ])
  })

  it('flags a title template with no page title placeholder', () => {
    expect(tags({
      head: { titleTemplate: 'My Site' },
    })).toEqual(['TitleTemplateMissingPlaceholder'])
  })

  it('accepts a title template with a placeholder', () => {
    expect(validateAppHead({ head: { titleTemplate: '%s | My Site' } })).toEqual([])
  })

  it('flags a relative social image when no site url is set', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:image', content: '/og.png' }] },
    })).toEqual([
      { _tag: 'RelativeSocialImage', level: 'warn', tag: 'og:image', src: '/og.png' },
    ])
  })

  it.each([
    ['og:image', { property: 'og:image', content: '//cdn.example.com/og.png' }],
    ['og:image', { property: 'og:image', content: 'data:image/svg+xml,<svg/>' }],
    ['og:image:secure_url', { property: 'og:image:secure_url', content: '/og.png' }],
    ['twitter:image:src', { name: 'twitter:image:src', content: '/card.png' }],
  ] as const)('flags non-http(s) social image for %s when no site url is set', (tag, entry) => {
    expect(validateAppHead({
      head: { meta: [entry] },
    })).toEqual([
      { _tag: 'RelativeSocialImage', level: 'warn', tag, src: entry.content },
    ])
  })

  it('accepts a relative social image once a site url is set', () => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:image', content: '/og.png' }] },
      siteConfig: { url: 'https://example.com' },
    })).toEqual([])
  })

  it.each([
    ['og:image', { property: 'og:image', content: 'https://example.com/og.svg' }, 'svg'],
    ['og:image', { property: 'og:image', content: 'https://example.com/og.AVIF?w=1200#hero' }, 'avif'],
    ['twitter:image', { name: 'twitter:image', content: '/card.svg?v=2' }, 'svg'],
    ['twitter:image:src', { name: 'twitter:image:src', content: 'https://example.com/card.avif' }, 'avif'],
    ['og:image:secure_url', { property: 'og:image:secure_url', content: 'https://example.com/card.SVG' }, 'svg'],
  ] as const)('flags unsupported social image format for %s (%s)', (tag, entry, format) => {
    const diagnostics = validateAppHead({
      head: { meta: [entry] },
      siteConfig: { url: 'https://example.com' },
    })
    expect(diagnostics).toEqual([
      { _tag: 'UnsupportedSocialImageFormat', level: 'warn', tag, src: entry.content, format },
    ])
    const formatted = formatAppHeadDiagnostic(diagnostics[0]!)
    expect(formatted).toContain(tag)
    expect(formatted).toContain(format.toUpperCase())
  })

  it.each([
    'https://example.com/og.png',
    'https://example.com/og.jpg?v=1',
    'https://example.com/og.webp#top',
    'https://example.com/svg/og.png',
    'https://example.com/og?format=svg',
    'https://example.com/logo.svg.png',
  ])('accepts supported social image URL %s', (content) => {
    expect(validateAppHead({
      head: { meta: [{ property: 'og:image', content }] },
      siteConfig: { url: 'https://example.com' },
    })).toEqual([])
  })
})

describe('clean configs', () => {
  it('reports nothing for a head with no issues', () => {
    expect(validateAppHead({
      head: {
        titleTemplate: '%s %separator %siteName',
        htmlAttrs: { lang: 'fr-FR' },
        meta: [{ name: 'theme-color', content: '#000000' }],
        link: [{ rel: 'icon', href: '/favicon.ico' }],
      },
      siteConfig: { name: 'Acme', url: 'https://example.com', defaultLocale: 'fr-FR' },
    })).toEqual([])
  })
})

describe('layered heads', () => {
  it('reads only the entry a later layer does not override', () => {
    // a base layer sets og:site_name, the project overrides it with the site name
    expect(validateAppHead({
      head: {
        metaByLayer: [
          [{ property: 'og:site_name', content: 'Acme' }],
          [{ property: 'og:site_name', content: 'Acme Inc' }],
        ],
      },
      siteConfig: { name: 'Acme Inc' },
    })).toEqual([
      { _tag: 'RedundantTag', level: 'info', tag: 'og:site_name', reason: 'nuxt-seo-utils sets it from your site config.' },
    ])
  })

  it('accepts a project layer that overrides a base layer tag', () => {
    expect(validateAppHead({
      head: {
        metaByLayer: [
          [{ name: 'description', content: 'Base description.' }],
          [{ name: 'description', content: 'Project description.' }],
        ],
      },
    })).toEqual([])
  })

  it('still flags a tag set twice inside one layer', () => {
    expect(tags({
      head: {
        metaByLayer: [
          [
            { name: 'description', content: 'One' },
            { name: 'description', content: 'Two' },
          ],
        ],
      },
    })).toEqual(['DuplicateTag'])
  })

  it('collects layer meta in the order unhead renders it', () => {
    const head = collectUserAppHead({
      options: {
        _layers: [
          { config: { app: { head: { meta: [{ name: 'description', content: 'Project' }] } } } },
          { config: { app: { head: { meta: [{ name: 'description', content: 'Base' }] } } } },
        ],
      },
    } as unknown as Parameters<typeof collectUserAppHead>[0])
    // Nuxt renders base layers first and the project last, so the project wins
    expect(head.metaByLayer).toEqual([
      [{ name: 'description', content: 'Base' }],
      [{ name: 'description', content: 'Project' }],
    ])
  })

  it('collects app.head.seoMeta, which reaches the head as meta tags', () => {
    const head = collectUserAppHead({
      options: {
        _layers: [
          { config: { app: { head: { seoMeta: { ogSiteName: 'Project' } } } } },
        ],
      },
    } as unknown as Parameters<typeof collectUserAppHead>[0])
    expect(head.metaByLayer).toEqual([
      [{ property: 'og:site_name', content: 'Project' }],
    ])
  })

  it('renders a layer seoMeta entry after the meta array of that layer', () => {
    const head = collectUserAppHead({
      options: {
        _layers: [
          {
            config: {
              app: {
                head: {
                  meta: [{ property: 'og:site_name', content: 'From meta' }],
                  seoMeta: { ogSiteName: 'From seoMeta' },
                },
              },
            },
          },
        ],
      },
    } as unknown as Parameters<typeof collectUserAppHead>[0])
    // extendNuxtConfigAppHeadSeoMeta appends unpacked seoMeta, so it wins the dedupe
    expect(head.metaByLayer!.at(-1)).toEqual([{ property: 'og:site_name', content: 'From seoMeta' }])
  })

  it('keeps the project value for scalars and html attributes', () => {
    const head = collectUserAppHead({
      options: {
        _layers: [
          { config: { app: { head: { titleTemplate: '%s | Project', htmlAttrs: { lang: 'fr' } } } } },
          { config: { app: { head: { titleTemplate: 'BASE %s', htmlAttrs: { lang: 'de' } } } } },
        ],
      },
    } as unknown as Parameters<typeof collectUserAppHead>[0])
    expect(head.titleTemplate).toBe('%s | Project')
    expect(head.htmlAttrs).toEqual({ lang: 'fr' })
  })
})
