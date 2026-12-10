const LOCALE_SEPARATOR_RE = /[-_]/
const LANGUAGE_RE = /^[a-z]{2,3}$/i
const SCRIPT_RE = /^[a-z]{4}$/i
const REGION_RE = /^(?:[a-z]{2}|\d{3})$/i

/**
 * Convert a BCP 47 locale to the `og:locale` format.
 *
 * Open Graph defines `og:locale` as `language_TERRITORY` (https://ogp.me/).
 * Facebook documents the same shape as `ll_CC`. Neither has a script subtag,
 * so `zh-Hant-TW` becomes `zh_TW`. A locale without a territory, such as `en`
 * or `sr-Latn`, has no `og:locale` value and returns `false`.
 */
export function toOgLocale(locale: string): string | false {
  const [language, ...subtags] = locale.split(LOCALE_SEPARATOR_RE)
  if (!language || !LANGUAGE_RE.test(language))
    return false
  const region = SCRIPT_RE.test(subtags[0] || '') ? subtags[1] : subtags[0]
  if (!region || !REGION_RE.test(region))
    return false
  return `${language.toLowerCase()}_${region.toUpperCase()}`
}
