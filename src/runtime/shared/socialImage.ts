import { parseURL } from 'ufo'

export type UnsupportedSocialImageFormat = 'svg' | 'avif'

export const ABSOLUTE_URL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i

const UNSUPPORTED_SOCIAL_IMAGE_EXT_RE = /\.(svg|avif)$/i

/**
 * Social crawlers (Slack, X, Facebook, LinkedIn) reject SVG and AVIF preview images.
 * Returns the unsupported extension when the URL pathname ends with `.svg` or `.avif`,
 * ignoring query strings and hashes.
 */
export function getUnsupportedSocialImageFormat(src: string): UnsupportedSocialImageFormat | undefined {
  const trimmed = src.trim()
  if (!trimmed)
    return undefined
  const { pathname } = parseURL(trimmed)
  const match = UNSUPPORTED_SOCIAL_IMAGE_EXT_RE.exec(pathname)
  return match?.[1]?.toLowerCase() as UnsupportedSocialImageFormat | undefined
}
