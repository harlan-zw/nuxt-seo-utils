export interface CanonicalRedirectOptions {
  host: boolean
  protocol: boolean
}

export interface RedirectToCanonicalSiteUrlOptions {
  /**
   * Redirect requests whose host does not match `site.url`.
   *
   * @default true
   */
  host?: boolean
  /**
   * Upgrade explicit HTTP requests (`x-forwarded-proto: http`) to HTTPS when `site.url` uses `https://`.
   *
   * Only enable this when a trusted TLS-terminating proxy sets `x-forwarded-proto` to the
   * client-facing scheme. Behind an inner proxy that overwrites `x-forwarded-proto: http`,
   * HTTPS requests would redirect to themselves.
   *
   * @default false
   */
  protocol?: boolean
}

export type RedirectToCanonicalSiteUrlOption = boolean | RedirectToCanonicalSiteUrlOptions

export function resolveCanonicalRedirectOptions(option?: RedirectToCanonicalSiteUrlOption): CanonicalRedirectOptions {
  if (!option)
    return { host: false, protocol: false }
  if (option === true)
    return { host: true, protocol: false }
  return {
    host: option.host !== false,
    protocol: option.protocol === true,
  }
}
