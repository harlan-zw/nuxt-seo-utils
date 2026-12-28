import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveCanonicalRedirectOptions } from '../../src/runtime/shared/canonicalRedirect'

const state = vi.hoisted(() => ({
  siteConfig: { url: 'https://example.com', env: 'production' },
  runtimeConfig: {} as Record<string, unknown>,
  sendRedirect: vi.fn((_event: unknown, location: string, code?: number) => ({ location, code })),
}))

vi.mock('nuxt/server', () => ({
  defineEventHandler: (fn: (event: any) => unknown) => fn,
  getRequestHeader: (event: { req: { headers: Headers } }, name: string) => event.req.headers.get(name) ?? undefined,
  sendRedirect: state.sendRedirect,
  useRuntimeConfig: () => state.runtimeConfig,
}))

vi.mock('#site-config/server/composables/getSiteConfig', () => ({
  getSiteConfig: () => state.siteConfig,
}))

const redirectCanonicalModule = import('../../src/runtime/server/middleware/redirectCanonical')

function createEvent(url: string, headers: Record<string, string> = {}, method = 'GET') {
  return {
    url: new URL(url),
    req: { method, headers: new Headers(headers) },
    res: { headers: new Headers() },
  }
}

describe('resolveCanonicalRedirectOptions', () => {
  it.each([
    [undefined, { host: false, protocol: false }],
    [false, { host: false, protocol: false }],
    [true, { host: true, protocol: false }],
    [{}, { host: true, protocol: false }],
    [{ protocol: true }, { host: true, protocol: true }],
    [{ host: false, protocol: true }, { host: false, protocol: true }],
    [{ host: false, protocol: false }, { host: false, protocol: false }],
  ])('normalises %j to %j', (input, expected) => {
    expect(resolveCanonicalRedirectOptions(input)).toEqual(expected)
  })
})

describe('redirectCanonical middleware', () => {
  beforeEach(() => {
    state.siteConfig = { url: 'https://example.com', env: 'production' }
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: false } }
    state.sendRedirect.mockClear()
  })

  it('does not upgrade HTTP to HTTPS on the canonical host when configured as boolean true', async () => {
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about?ref=1', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    })

    handler(event)

    expect(state.sendRedirect).not.toHaveBeenCalled()
  })

  it('redirects mismatched hosts to canonical site.url when configured as boolean true', async () => {
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('https://www.example.com/about?ref=1', {
      'x-forwarded-host': 'www.example.com',
      'x-forwarded-proto': 'https',
    })

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/about?ref=1', 301)
    expect(event.res.headers.get('x-nuxt-seo-redirected')).toBe('true')
  })

  it('redirects HTTP to HTTPS with 301 when protocol opt-in is enabled and x-forwarded-proto is http', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about?ref=1', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    })

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/about?ref=1', 301)
    expect(event.res.headers.get('x-nuxt-seo-redirected')).toBe('true')
  })

  it.each([
    'HTTP',
    'http, https',
    '  Http , https ',
  ])('redirects when protocol opt-in is enabled and first comma-separated x-forwarded-proto value is http (%s)', async (proto) => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/blog', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': proto,
    })

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/blog', 301)
  })

  it.each([
    ['absent', {}],
    ['https', { 'x-forwarded-proto': 'https' }],
    ['https first in list', { 'x-forwarded-proto': 'https, http' }],
    ['overridden by cf-visitor https', { 'x-forwarded-proto': 'http', 'cf-visitor': '{"scheme":"https"}' }],
    ['overridden by Forwarded proto=https', { 'x-forwarded-proto': 'http', 'forwarded': 'for=1.2.3.4;proto=https' }],
    ['overridden by quoted Forwarded proto="https"', { 'x-forwarded-proto': 'http', 'forwarded': 'for=1.2.3.4;proto="https"' }],
    ['overridden by x-forwarded-ssl on', { 'x-forwarded-proto': 'http', 'x-forwarded-ssl': 'on' }],
    ['overridden by front-end-https on', { 'x-forwarded-proto': 'http', 'front-end-https': 'on' }],
  ])('honors HTTPS loop guards when protocol opt-in is enabled and x-forwarded-proto is %s', async (_label, extraHeaders) => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about', {
      'x-forwarded-host': 'example.com',
      ...extraHeaders,
    })

    handler(event)

    expect(state.sendRedirect).not.toHaveBeenCalled()
  })

  it.each([
    'for=192.0.2.1;proto=http;ext="a;proto=https;b"',
    'for=192.0.2.1;proto=http, for=198.51.100.1;proto=https',
  ])('still upgrades when Forwarded first hop is http (%s)', async (forwarded) => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
      forwarded,
    })

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/about', 301)
  })

  it('does not redirect when request URL protocol is already https', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('https://example.com/about', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    })

    handler(event)

    expect(state.sendRedirect).not.toHaveBeenCalled()
  })

  it('uses 308 for non-GET/HEAD HTTP to HTTPS upgrades so request bodies are preserved', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/contact', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    }, 'POST')

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/contact', 308)
  })

  it('uses 308 for combined host and HTTP to HTTPS upgrades on non-GET/HEAD requests', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://www.example.com/contact', {
      'x-forwarded-host': 'www.example.com',
      'x-forwarded-proto': 'http',
    }, 'POST')

    handler(event)

    expect(state.sendRedirect).toHaveBeenCalledWith(event, 'https://example.com/contact', 308)
  })

  it('does not redirect HTTP when canonical site.url uses http', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    state.siteConfig = { url: 'http://example.com', env: 'production' }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    })

    handler(event)

    expect(state.sendRedirect).not.toHaveBeenCalled()
  })

  it('skips protocol redirect when x-nuxt-seo-redirected header is already set', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: true, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown
    const event = createEvent('http://example.com/about', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
      'x-nuxt-seo-redirected': 'true',
    })

    handler(event)

    expect(state.sendRedirect).not.toHaveBeenCalled()
  })

  it('supports protocol-only mode when host is explicitly disabled without rewriting alias hosts', async () => {
    state.runtimeConfig = { 'seo-utils-canonical-redirect': { host: false, protocol: true } }
    const handler = (await redirectCanonicalModule).default as (e: any) => unknown

    const otherHostHttps = createEvent('https://www.example.com/about', {
      'x-forwarded-host': 'www.example.com',
      'x-forwarded-proto': 'https',
    })
    handler(otherHostHttps)
    expect(state.sendRedirect).not.toHaveBeenCalled()

    const otherHostHttp = createEvent('http://www.example.com/about', {
      'x-forwarded-host': 'www.example.com',
      'x-forwarded-proto': 'http',
    })
    handler(otherHostHttp)
    expect(state.sendRedirect).not.toHaveBeenCalled()

    const sameHostHttp = createEvent('http://example.com/about', {
      'x-forwarded-host': 'example.com',
      'x-forwarded-proto': 'http',
    })
    handler(sameHostHttp)
    expect(state.sendRedirect).toHaveBeenCalledWith(sameHostHttp, 'https://example.com/about', 301)
  })
})
