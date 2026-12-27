import { defineEventHandler, getRequestHeader, sendRedirect } from 'nuxt/server'
import { joinURL } from 'ufo'
import { getSiteConfig } from '#site-config/server/composables/getSiteConfig'

// `getRequestHost` from `nuxt/server` runs through Nuxt's core server module on Nitro 2, which
// imports app.config. Under `future.compatibilityVersion: 5` nothing defines `defineAppConfig` in
// the server bundle, so the server would throw while it starts. Read the headers instead.
function getForwardedHost(e: Parameters<typeof getRequestHeader>[0]): string {
  return getRequestHeader(e, 'x-forwarded-host')?.split(',')[0]?.trim() || getRequestHeader(e, 'host') || ''
}

function getForwardedProto(e: Parameters<typeof getRequestHeader>[0]): string {
  return getRequestHeader(e, 'x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase() || ''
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
  const siteConfigUrl = new URL(e.url.pathname, siteConfig.url)
  const siteConfigHostName = siteConfigUrl.host
  const host = getForwardedHost(e)
  // check for redirect header
  if (e.req.headers.get('x-nuxt-seo-redirected') || host.includes('http') || host.replace('https://', '').includes(':')) {
    return
  }
  const isHostMismatch = host.split(':')[0] !== siteConfigHostName.split(':')[0]
  // Only upgrade HTTP to HTTPS when a proxy explicitly sends `x-forwarded-proto: http`.
  // Never redirect when the header is absent, to avoid loops behind TLS-terminating proxies.
  const isProtocolMismatch = siteConfigUrl.protocol === 'https:' && getForwardedProto(e) === 'http'
  // if origin doesn't match site, do a redirect
  // we need to avoid redirect loops so check if the origin is already a redirect
  if (isHostMismatch || isProtocolMismatch) {
    // set a header to avoid redirect loops
    e.res.headers.set('x-nuxt-seo-redirected', 'true')
    return sendRedirect(e, joinURL(siteConfig.url, e.url.pathname + e.url.search), 301)
  }
})
