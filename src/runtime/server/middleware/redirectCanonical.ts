import type { RedirectToCanonicalSiteUrlOption } from '../../shared/canonicalRedirect'
import { defineEventHandler, getRequestHeader, sendRedirect, useRuntimeConfig } from 'nuxt/server'
import { joinURL } from 'ufo'
import { getSiteConfig } from '#site-config/server/composables/getSiteConfig'
import { resolveCanonicalRedirectOptions } from '../../shared/canonicalRedirect'

const CF_VISITOR_HTTPS_RE = /"scheme"\s*:\s*"https"/i

// `getRequestHost` from `nuxt/server` runs through Nuxt's core server module on Nitro 2, which
// imports app.config. Under `future.compatibilityVersion: 5` nothing defines `defineAppConfig` in
// the server bundle, so the server would throw while it starts. Read the headers instead.
function getForwardedHost(e: Parameters<typeof getRequestHeader>[0]): string {
  return getRequestHeader(e, 'x-forwarded-host')?.split(',')[0]?.trim() || getRequestHeader(e, 'host') || ''
}

function getForwardedProto(e: Parameters<typeof getRequestHeader>[0]): string {
  return getRequestHeader(e, 'x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() || ''
}

function splitOutsideQuotes(input: string, delimiter: string): string[] {
  const parts: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!
    if (ch === '\\' && inQuotes && i + 1 < input.length) {
      current += ch + input[++i]!
      continue
    }
    if (ch === '"') {
      inQuotes = !inQuotes
      current += ch
      continue
    }
    if (ch === delimiter && !inQuotes) {
      parts.push(current)
      current = ''
      continue
    }
    current += ch
  }
  parts.push(current)
  return parts
}

function getForwardedHeaderProto(header: string): string {
  const firstEntry = splitOutsideQuotes(header, ',')[0] || ''
  for (const param of splitOutsideQuotes(firstEntry, ';')) {
    const eq = param.indexOf('=')
    if (eq === -1)
      continue
    if (param.slice(0, eq).trim().toLowerCase() !== 'proto')
      continue
    const raw = param.slice(eq + 1).trim()
    const unquoted = raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1) : raw
    return unquoted.toLowerCase()
  }
  return ''
}

function isExplicitHttpRequest(e: Parameters<typeof getRequestHeader>[0] & { url: URL }): boolean {
  if (e.url.protocol === 'https:')
    return false
  // If another proxy header already indicates an upstream HTTPS connection (for example
  // Cloudflare Flexible SSL or RFC 7239 Forwarded), never upgrade based on an inner hop.
  if (getRequestHeader(e, 'x-forwarded-ssl')?.trim().toLowerCase() === 'on')
    return false
  if (getRequestHeader(e, 'front-end-https')?.trim().toLowerCase() === 'on')
    return false
  const forwarded = getRequestHeader(e, 'forwarded')
  if (forwarded && getForwardedHeaderProto(forwarded) === 'https')
    return false
  const cfVisitor = getRequestHeader(e, 'cf-visitor')
  if (cfVisitor && CF_VISITOR_HTTPS_RE.test(cfVisitor))
    return false
  return getForwardedProto(e) === 'http'
}

export default defineEventHandler((e) => {
  // avoid redirecting in prerender mode
  if (import.meta.prerender) {
    return
  }
  const path = e.url.pathname
  // we only care about routes getting indexed
  if (path.startsWith('/_nuxt') || path.startsWith('/__nuxt') || path.startsWith('/api')) {
    return
  }
  // ignore files
  if (path.split('/').pop()?.includes('.')) {
    return
  }
  const siteConfig = getSiteConfig(e)
  if (!siteConfig.url || siteConfig.env !== 'production') {
    return
  }
  const canonicalRedirect = resolveCanonicalRedirectOptions(
    (useRuntimeConfig()['seo-utils-canonical-redirect'] as RedirectToCanonicalSiteUrlOption | undefined) ?? true,
  )
  const siteConfigUrl = new URL(e.url.pathname, siteConfig.url)
  const siteConfigHostName = siteConfigUrl.host
  const host = getForwardedHost(e)
  // check for redirect header
  if (e.req.headers.get('x-nuxt-seo-redirected') || host.includes('http') || host.replace('https://', '').includes(':')) {
    return
  }
  const isSameHost = host.split(':')[0] === siteConfigHostName.split(':')[0]
  const isHostMismatch = canonicalRedirect.host && !isSameHost
  // Only upgrade HTTP to HTTPS when explicitly opted in (`redirectToCanonicalSiteUrl: { protocol: true }`),
  // a trusted proxy sends `x-forwarded-proto: http`, and no other header indicates upstream HTTPS.
  // When `host: false`, limit protocol upgrades to the canonical host so alias hosts are not rewritten.
  const isProtocolMismatch = canonicalRedirect.protocol
    && (canonicalRedirect.host || isSameHost)
    && siteConfigUrl.protocol === 'https:'
    && isExplicitHttpRequest(e)
  // if origin doesn't match site, do a redirect
  // we need to avoid redirect loops so check if the origin is already a redirect
  if (isHostMismatch || isProtocolMismatch) {
    // set a header to avoid redirect loops
    e.res.headers.set('x-nuxt-seo-redirected', 'true')
    const method = e.req.method?.toUpperCase()
    const status = isProtocolMismatch && method && method !== 'GET' && method !== 'HEAD' ? 308 : 301
    return sendRedirect(e, joinURL(siteConfig.url, e.url.pathname + e.url.search), status)
  }
})
