import type { QueryObject } from 'ufo'
import { parseURL, stringifyParsedURL, stringifyQuery } from 'ufo'

const LOCALE_UNDERSCORE_RE = /_/g
const DEFAULT_LOCALE = 'en'
// a run of percent-encoded bytes from 0x80 up, which is how UTF-8 characters outside ASCII appear in a path
const ENCODED_NON_ASCII_RE = /(?:%[89a-f][\da-f])+/gi
// a single percent-encoded ASCII byte (0x00-0x7F), such as %2F
const ENCODED_ASCII_RE = /(%[0-7][\da-f])/gi
// raw characters outside US-ASCII in a path segment (e.g. decoded UTF-8 from vue-router)
const RAW_NON_ASCII_RE = /\P{ASCII}+/gu
const HAS_NON_ASCII_RE = /\P{ASCII}/u

export interface CanonicalUrlOptions {
  lowercase: boolean
  /** BCP 47 or underscore locale. Lowercasing follows its rules, for example Turkish dotless ı. */
  locale?: string
}

/**
 * The one normaliser for absolute URLs that name the page: the canonical link, og:url,
 * share links, and Schema.org breadcrumb items. Navigation links never pass through it.
 */
export function normaliseCanonicalUrl(url: string, { lowercase, locale }: CanonicalUrlOptions): string {
  if (!lowercase) {
    if (!HAS_NON_ASCII_RE.test(url))
      return url
    const parsed = parseURL(url)
    if (!HAS_NON_ASCII_RE.test(parsed.pathname))
      return url
    parsed.pathname = encodeNonAsciiPath(parsed.pathname, false)
    return stringifyParsedURL(parsed)
  }
  const parsed = parseURL(url)
  // Locale rules apply to the path only. A Turkish ı in the host names another host,
  // and query values and the hash keep their meaning only as authored.
  if (parsed.host)
    parsed.host = parsed.host.toLowerCase()
  parsed.pathname = lowercasePath(parsed.pathname, locale)
  return stringifyParsedURL(parsed)
}

function encodeNonAsciiPath(path: string, lowercaseHex: boolean): string {
  return path.replace(RAW_NON_ASCII_RE, (run) => {
    try {
      const encoded = encodeURIComponent(run)
      return lowercaseHex ? encoded.toLowerCase() : encoded
    }
    catch {
      // lone surrogate or invalid UTF-16
      return run
    }
  })
}

function lowercasePath(path: string, locale: string | undefined): string {
  const lower = localeLowercase(locale)
  // Paths may arrive percent-encoded or decoded. Keep escaped ASCII bytes (such as %2F)
  // opaque so their hex digits never supply letter context to adjacent Unicode characters,
  // while decoding percent-encoded non-ASCII runs before lowercasing so raw and encoded
  // letters share context (e.g. Greek final sigma in /AΣ and /A%CE%A3).
  return path.split(ENCODED_ASCII_RE).map((part, index) => {
    if (index % 2 === 1)
      return part.toLowerCase()
    const decoded = part.replace(ENCODED_NON_ASCII_RE, (run) => {
      try {
        return decodeURIComponent(run)
      }
      catch {
        // not valid UTF-8
        return run
      }
    })
    return encodeNonAsciiPath(lower(decoded), true)
  }).join('')
}

function localeLowercase(locale: string | undefined): (value: string) => string {
  // Without a locale, `toLocaleLowerCase` follows the runtime default, so server and browser disagree.
  const tag = locale ? locale.replace(LOCALE_UNDERSCORE_RE, '-') : DEFAULT_LOCALE
  try {
    ''.toLocaleLowerCase(tag)
    return value => value.toLocaleLowerCase(tag)
  }
  catch {
    // invalid locale tag
    return value => value.toLowerCase()
  }
}

/**
 * Normalises the page URL and keeps only whitelisted query keys, sorted.
 */
export function resolveCanonicalUrl(url: string, query: QueryObject, options: CanonicalUrlOptions & { queryWhitelist: string[] }): string {
  const normalised = normaliseCanonicalUrl(url, options)
  const filteredQuery = Object.fromEntries(
    Object.entries(query)
      .filter(([key]) => options.queryWhitelist.includes(key))
      .sort(([a], [b]) => a.localeCompare(b)),
  ) as QueryObject
  return Object.keys(filteredQuery).length
    ? `${normalised}?${stringifyQuery(filteredQuery)}`
    : normalised
}
