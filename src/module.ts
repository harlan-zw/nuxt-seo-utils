import type { Redirects } from './build-time/redirects'
import type { RedirectToCanonicalSiteUrlOption } from './runtime/shared/canonicalRedirect'
import type { MetaFlatSerializable } from './runtime/types'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  addImports,
  addPlugin,
  addPluginTemplate,
  addServerHandler,
  addTemplate,
  addTypeTemplate,
  addVitePlugin,
  createResolver,
  defineNuxtModule,
  directoryToURL,
  getNuxtVersion,
  hasNuxtModule,
} from '@nuxt/kit'
import { unpackMeta } from '@unhead/vue/utils'
import { defu } from 'defu'
import { resolveModulePath } from 'exsolve'
import { useSiteConfig } from 'nuxt-site-config/kit'
import { renderNitroTypeAugmentations, setupNitroRuntimeCompatibility, setupRuntimeAliases, useModuleLogger } from 'nuxtseo-shared/kit'
import { dirname, relative } from 'pathe'
import extendNuxtConfigAppHeadSeoMeta from './build-time/extendNuxtConfigAppHeadSeoMeta.ts'
import extendNuxtConfigAppHeadTypes from './build-time/extendNuxtConfigAppHeadTypes.ts'
import generateTagsFromPageDirImages from './build-time/generateTagsFromPageDirImages.ts'
import generateTagsFromPublicFiles from './build-time/generateTagsFromPublicFiles.ts'
import { partitionColorModeIconLinks } from './build-time/iconAssets.ts'
import minifyStaticHead from './build-time/minifyStaticHead.ts'
import { resolveUnheadVitePluginSource } from './build-time/resolveUnheadVitePluginSource.ts'
import setupNuxtConfigAppHeadWithMoreDefaults from './build-time/setupNuxtConfigAppHeadWithMoreDefaults.ts'
import { setupRedirects } from './build-time/setupRedirects.ts'
import { collectUserAppHead, formatAppHeadDiagnostic, validateAppHead } from './build-time/validateAppHead.ts'
import { formatRenderingDiagnostic, validateRendering } from './build-time/validateRendering.ts'
import { setupDevToolsUI } from './build/devtools.ts'
import { resolveCanonicalRedirectOptions } from './runtime/shared/canonicalRedirect.ts'

export type { GoneUrl, MovedUrl, RedirectDate, RedirectInput, Redirects } from './build-time/redirects'
export type { RedirectToCanonicalSiteUrlOption, RedirectToCanonicalSiteUrlOptions } from './runtime/shared/canonicalRedirect'

export interface ModuleOptions {
  /**
   * Whether the SEO experiements should run.
   *
   * @default true
   */
  enabled: boolean
  /**
   * Should the files in the public directory be used to infer tags such as favicon, apple-touch-icon, and
   * open graph images.
   *
   * @default true
   */
  metaDataFiles: boolean
  /**
   * Should head data be inferred from the current input to fill in the gaps.
   *
   * For example:
   * - If you supply a title, this will automatically add an og:title.
   * - If you provide an og:image, it will automatically add a twitter:image.
   *
   * @default true
   */
  automaticOgAndTwitterTags: boolean
  /**
   * Whether to infer Twitter metadata from Open Graph metadata.
   *
   * @default true on Nuxt 4, false on Nuxt 5
   */
  automaticTwitterTags: boolean
  /**
   * Attempts to treeshake the `useSeoMeta` function. Can save around 5kb in the client bundle.
   *
   * @default true
   */
  treeShakeUseSeoMeta: boolean
  /**
   * Injects site config into the `useHead` composable such as setting the title template
   *
   * @default true
   */
  mergeWithSiteConfig: boolean
  /**
   * Adds `head` and `seoMeta` to the route rules and app config.
   *
   * @default true
   */
  extendRouteRules: boolean
  /**
   * Tries to convert relative image paths to absolute paths in meta tags.
   *
   * @default true
   */
  fixRequiredAbsoluteMetaTagsLinks: boolean
  /**
   * Extends the `head` in the Nuxt config with the `seoMeta` object.
   *
   * @default true
   */
  extendNuxtConfigAppHeadSeoMeta: boolean
  /**
   * Augments the head schema with `/public` files making it easier to reference them in the head.
   *
   * @default true
   */
  extendNuxtConfigAppHeadTypes: boolean
  /**
   * @dead
   */
  setupNuxtConfigAppHeadWithMoreDefaults: boolean

  /**
   * Will ensure a title is always set by providing a fallback title based on the casing the last slug segment.
   *
   * @default true
   */
  fallbackTitle?: boolean
  /**
   * Will set up a number of defaults for meta tags and Schema.org, if the modules and config are available.
   *
   * @default true
   */
  automaticDefaults?: boolean
  /**
   * Keep the module's generated crawler defaults in server-rendered HTML.
   * Applies to production builds with SSR enabled.
   *
   * @default false
   */
  serverOnlyCrawlerDefaults?: boolean
  /**
   * When enabled, it will whitelist the query parameters that are allowed in the canonical URL.
   */
  canonicalQueryWhitelist?: string[]
  /**
   * When enabled, it will lowercase the canonical URL.
   *
   * @default true
   */
  canonicalLowercase?: boolean
  /**
   * When enabled, redirects requests to the canonical `site.url` on non-dev environments.
   *
   * - `true`: Redirects mismatched hosts only (`{ host: true, protocol: false }`).
   * - `false`: Disabled.
   * - `{ host?: boolean, protocol?: boolean }`: Toggle host and protocol redirects independently.
   *   `host` defaults to `true`. `protocol` defaults to `false`; only enable `protocol: true` when a
   *   trusted TLS-terminating proxy sets `x-forwarded-proto` to the client-facing scheme.
   *
   * @default false
   */
  redirectToCanonicalSiteUrl?: RedirectToCanonicalSiteUrlOption

  /**
   * Old URLs keyed by path, without `app.baseURL`. A trailing `/**` matches the path and every path below it.
   *
   * - A moved URL sets `to`. Requests get a permanent redirect (301, or 308).
   * - A gone URL sets `statusCode: 410` (or 404) and no `to`. Requests get the error page with that status.
   *
   * Every entry records `addedAt`. The build lists entries older than `redirectReviewAfterDays` for review.
   * No entry expires on its own.
   *
   * @example
   * redirects: {
   *   '/old-post': { to: '/blog/new-post', addedAt: '2026-10-13' },
   *   '/spring-sale': { statusCode: 410, addedAt: '2026-10-13', reason: 'The sale ended.' },
   * }
   */
  redirects?: Redirects
  /**
   * Days after an entry's `addedAt` or `reviewedAt` until `nuxt dev` and `nuxt build` list it for review.
   * Set `false` to turn off the review.
   *
   * @default 365
   */
  redirectReviewAfterDays?: number | false

  /**
   * Sets the `tagPriority` for SEO and Open Graph meta tags generated by this module.
   * Uses unhead's priority aliases: `'low'` (default) ensures module tags act as fallbacks
   * that page-level `useSeoMeta()` calls can override. Use a numeric value or `'critical'`/`'high'`
   * to place tags earlier in the `<head>` (useful for OG crawlers with byte limits).
   *
   * @default 'low'
   */
  tagPriority: number | 'critical' | 'high' | 'low' | `before:${string}` | `after:${string}`

  /**
   * The SEO meta object to be used as defaults.
   */
  meta: MetaFlatSerializable

  /**
   * Minify inline `<script>` and `<style>` tags in SSR responses. Both toggles are independent.
   *
   * - `true`: Enables both build and runtime minification.
   * - `false`: Disabled.
   * - `{ build?: boolean, runtime?: boolean }`: Toggle each mode independently.
   *
   * **Build mode**: Minifies static `app.head` JavaScript/styles with parser-based tooling, plus JSON/CSS in prerendered HTML.
   * **Runtime mode**: Minifies inline JSON/CSS per SSR request. Preserves dynamic JavaScript and custom script types.
   *
   * @default { build: true, runtime: false }
   */
  minify: boolean | { build?: boolean, runtime?: boolean }

  /**
   * Checks the `app.head` in your Nuxt config for conflicts, redundant tags, and dead tags.
   * Warnings print on dev server start and on build.
   *
   * @default true
   */
  validateAppHead: boolean
  /**
   * Enables debug logs and a debug endpoint.
   *
   * @default false
   */
  debug: boolean
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: 'nuxt-seo-utils',
    configKey: 'seo',
    compatibility: {
      nuxt: '^4.6.0 || ^5.0.0-0',
    },
  },
  moduleDependencies: {
    '@nuxtjs/i18n': {
      version: '>=8',
      optional: true,
    },
    'nuxt-i18n-micro': {
      version: '>=1',
      optional: true,
    },
    // Keep package-relative resolution until the minimum Nuxt version includes this fix:
    // https://github.com/nuxt/nuxt/pull/36542
    [fileURLToPath(import.meta.resolve('nuxt-site-config'))]: {
      version: '>=5.0.0',
    },
  },
  defaults: nuxt => ({
    enabled: true,
    debug: false,
    redirectToCanonicalSiteUrl: false,
    redirectReviewAfterDays: 365,
    automaticDefaults: true,
    serverOnlyCrawlerDefaults: false,
    fallbackTitle: true,
    metaDataFiles: true,
    mergeWithSiteConfig: true,
    extendRouteRules: true,
    fixRequiredAbsoluteMetaTagsLinks: true,
    extendNuxtConfigAppHeadSeoMeta: true,
    treeShakeUseSeoMeta: true,
    extendNuxtConfigAppHeadTypes: true,
    setupNuxtConfigAppHeadWithMoreDefaults: true,
    automaticOgAndTwitterTags: true,
    automaticTwitterTags: Number.parseInt(getNuxtVersion(nuxt), 10) < 5,
    canonicalLowercase: true,
    validateAppHead: true,
    tagPriority: 'low',
    minify: { build: true, runtime: false },
  }),
  async setup(config, nuxt) {
    const logger = useModuleLogger('nuxt-seo-utils', config, nuxt)
    if (config.enabled === false) {
      logger.debug('The module is disabled, skipping setup.')
      return
    }
    const nitroCompatibility = setupNitroRuntimeCompatibility(nuxt)
    const { resolve, resolvePath } = createResolver(import.meta.url)
    const { version } = JSON.parse(await readFile(resolve('../package.json'), 'utf8')) as { version: string }

    const runtimeDir = resolve('./runtime')
    const serverOnlyCrawlerDefaults = config.serverOnlyCrawlerDefaults === true && nuxt.options.ssr && !nuxt.options.dev
    addTemplate({
      filename: 'seo-utils-build-options.ts',
      write: true,
      getContents: () => `export const serverOnlyCrawlerDefaults = ${serverOnlyCrawlerDefaults}`,
    })
    if (config.metaDataFiles) {
      // we need ssr to resolve the tags to the absolute path
      const { hasIcons, diagnostics, socialImageMeta } = await generateTagsFromPublicFiles(nuxt, serverOnlyCrawlerDefaults)
      if (serverOnlyCrawlerDefaults && socialImageMeta.length) {
        addPluginTemplate({
          filename: 'seo-utils-public-social-images.server.ts',
          mode: 'server',
          order: -30,
          getContents: () => `import { defineNuxtPlugin } from 'nuxt/app'
export default defineNuxtPlugin((nuxtApp) => {
  if (nuxtApp.payload?.error)
    return
  // Authored app metadata and page images take precedence over public fallbacks.
  nuxtApp.ssrContext?.head.push({ meta: ${JSON.stringify(socialImageMeta)} }, { tagPriority: 'low' })
})`,
        })
      }
      await generateTagsFromPageDirImages(nuxt, serverOnlyCrawlerDefaults)
      if (serverOnlyCrawlerDefaults) {
        addPlugin({
          src: resolve(runtimeDir, 'app/plugins/pageImages.server'),
          mode: 'server',
          order: -29,
        })
      }

      if (nuxt.options.dev) {
        diagnostics.forEach((diagnostic) => {
          if (diagnostic._tag === 'IconSizesNormalized') {
            logger.warn(`Normalized icon sizes for ${diagnostic.href} from "${diagnostic.configured}" to "${diagnostic.resolved}" to match the local file.`)
          }
          else if (diagnostic._tag === 'IconHrefNormalized') {
            logger.warn(`Normalized local icon href from "${diagnostic.configured}" to "${diagnostic.resolved}" to include app.baseURL.`)
          }
        })
        if (!hasIcons) {
          const publicDir = resolve(nuxt.options.rootDir, nuxt.options.dir.public)
          const logoPatterns = ['logo.svg', 'logo.png', 'icon.svg', 'icon.png', 'logo.jpg', 'logo.webp']
          const foundSource = logoPatterns.find(p => existsSync(resolve(publicDir, p)))
            || logoPatterns.find(p => existsSync(resolve(nuxt.options.rootDir, p)))

          const sourceArg = foundSource || '<your-logo.svg>'
          logger.info(`No favicon detected. Generate icons with:\n  npx nuxt-seo-utils icons --source ${sourceArg}`)
        }

        addServerHandler({
          middleware: true,
          handler: resolve(runtimeDir, 'server/middleware/resolveImagesInPagesDir'),
        })
      }
    }

    const hasI18n = hasNuxtModule('@nuxtjs/i18n') || hasNuxtModule('nuxt-i18n-micro')
    // Keeps og:image:*, the public twitter:image copy, and og:url in step with the tags that win.
    addPlugin({
      src: resolve(runtimeDir, './app/plugins/derivedTags'),
    })
    if (config.automaticDefaults) {
      // i18n complicates things, we need to run the server plugin at the right time, client is fine
      if (hasI18n) {
        addPlugin({
          src: resolve(runtimeDir, `./app/plugins/defaultsWaitI18n`),
        })
      }
      else {
        addPlugin({
          src: resolve(runtimeDir, `./app/plugins/defaults`),
        })
      }
    }
    if (config.fallbackTitle) {
      if (hasI18n) {
        addPlugin({
          src: resolve(runtimeDir, './app/plugins/titlesWaitI18n'),
        })
      }
      else {
        addPlugin({
          src: resolve(runtimeDir, './app/plugins/titles'),
        })
      }
    }

    if (!hasI18n) {
      addImports({
        from: resolve(runtimeDir, `./app/composables/polyfills`),
        name: 'useI18n',
      })
    }

    addImports({
      from: resolve(runtimeDir, `./app/composables/useBreadcrumbItems`),
      name: 'useBreadcrumbItems',
    })

    addImports({
      from: resolve(runtimeDir, `./app/composables/useFallbackTitle`),
      name: 'useFallbackTitle',
    })

    addImports({
      from: resolve(runtimeDir, `./app/composables/useShareLinks`),
      name: 'useShareLinks',
    })

    // TODO blocked by https://github.com/nuxt/nuxt/issues/25532
    // if (nuxt.options.experimental?.defaults?.nuxtLink && typeof nuxt.options.experimental?.defaults?.nuxtLink?.trailingSlash == 'undefined')
    //   nuxt.options.experimental.defaults.nuxtLink.trailingSlash = siteConfig.trailingSlash ? 'append' : 'remove'

    // if user disables certain modules we need to pollyfill the imports
    const polyfills = [
      // @ts-expect-error runtime type
      ...((!hasNuxtModule('nuxt-schema-org') || nuxt.options.schemaOrg?.enabled === false)
        ? [
            'useSchemaOrg',
            'defineWebSite',
            'defineWebPage',
            'defineBreadcrumb',
          ]
        : []),
    ]
    polyfills.forEach((name) => {
      // add pollyfill
      addImports({
        from: resolve(runtimeDir, './app/composables/polyfills'),
        name,
      })
    })
    nuxt.options.experimental.headNext = true

    const headTemplateParams = (nuxt.options.app.head as Record<string, any> | undefined)?.templateParams as Record<string, any> | undefined
    // add redirect middleware
    const canonicalRedirect = resolveCanonicalRedirectOptions(config.redirectToCanonicalSiteUrl)
    nuxt.options.runtimeConfig['seo-utils-canonical-redirect'] = canonicalRedirect
    if (!nuxt.options.dev && (canonicalRedirect.host || canonicalRedirect.protocol)) {
      addServerHandler({
        handler: resolve(runtimeDir, './server/middleware/redirectCanonical'),
        middleware: true,
      })
    }
    setupRedirects(config.redirects, config.redirectReviewAfterDays ?? 365, {
      nuxt,
      logger,
      middleware: resolve(runtimeDir, './server/middleware/redirects'),
      sitemapPlugin: resolve(runtimeDir, './server/plugins/redirectSitemapRules'),
      now: new Date(),
      hasI18n,
    })
    setupRuntimeAliases({ namespace: '#seo-utils', app: resolve(runtimeDir, './app') }, nuxt)
    // Resolve the optional schema integration without importing the server-side #imports alias.
    // @ts-expect-error schemaOrg is added by the optional module
    const hasSchemaOrg = hasNuxtModule('nuxt-schema-org') && nuxt.options.schemaOrg?.enabled !== false
    nuxt.options.alias['#seo-utils-schema'] = hasSchemaOrg
      ? resolve(runtimeDir, './app/composables/schemaOrg')
      : resolve(runtimeDir, './app/composables/polyfills')
    nuxt.options.runtimeConfig.public['nuxt-seo-utils-version'] = nuxt.options.runtimeConfig.public['nuxt-seo-utils-version'] || version || ''
    const seoRuntimeConfig = defu(nuxt.options.runtimeConfig.public['seo-utils'] || {}, {
      canonicalQueryWhitelist: config.canonicalQueryWhitelist ?? [
        'page',
        'sort',
        'filter',
        'search',
        'q',
        'category',
        'tag',
      ],
      canonicalLowercase: config.canonicalLowercase,
      automaticTwitterTags: config.automaticTwitterTags,
      tagPriority: config.tagPriority,
      separator: headTemplateParams?.separator,
      titleSeparator: headTemplateParams?.titleSeparator,
    })
    Object.assign(nuxt.options.runtimeConfig.public, { 'seo-utils': seoRuntimeConfig })

    if (config.extendNuxtConfigAppHeadSeoMeta)
      extendNuxtConfigAppHeadSeoMeta()

    if (config.setupNuxtConfigAppHeadWithMoreDefaults) {
      setupNuxtConfigAppHeadWithMoreDefaults(nuxt, serverOnlyCrawlerDefaults
        ? resolve(runtimeDir, 'app/plugins/defaultOgType.server')
        : undefined)
    }

    if (config.extendNuxtConfigAppHeadTypes)
      extendNuxtConfigAppHeadTypes()

    addTypeTemplate({
      filename: 'module/nuxt-seo-utils.d.ts',
      getContents: (data) => {
        const typesPath = relative(resolve(data.nuxt!.options.rootDir, data.nuxt!.options.buildDir, 'module'), resolve('runtime/types'))
        const routeRuleTypes = `seoMeta?: import('${typesPath}').MetaFlatSerializable
head?: import('${typesPath}').Head`
        const nitroTypes = renderNitroTypeAugmentations(nitroCompatibility, {
          routeRules: routeRuleTypes,
          routeConfig: routeRuleTypes,
        })
        return `// Generated by nuxt-seo-utils

import type { RobotsContext } from '#robots/types'

${nitroTypes}

export {}
`
      },
    }, {
      nitro: true,
      nuxt: true,
    })

    const appRuntimeDir = resolve(runtimeDir, './app')
    nuxt.hook('modules:done', () => {
      if (!hasNuxtModule('@nuxtjs/color-mode', nuxt))
        return

      const headConfig = nuxt.options.app.head as Record<string, any>
      const result = partitionColorModeIconLinks(headConfig.link || [])
      if (result._tag === 'StaticIconLinks')
        return

      headConfig.link = result.links
      const seoRuntimeConfig = nuxt.options.runtimeConfig.public['seo-utils']
      Object.assign(seoRuntimeConfig, { colorModeIcons: result.icons })
      addPlugin({ src: resolve(appRuntimeDir, 'plugins', 'colorModeIcons') })
    })
    // Seed nuxt.options.unhead.vite so compatibilityVersion 5 (which registers
    // @unhead/vue/vite itself) uses the same config as our fallback registration.
    // Users can pass false to disable the plugin entirely, or override any option.
    ;(nuxt.options as any).unhead = defu(
      nuxt.options.unhead as { vite?: false | Record<string, any> } | undefined,
      { vite: config.treeShakeUseSeoMeta ? { validate: !nuxt.options.test } : false },
    )
    const viteOpts = (nuxt.options as any).unhead.vite
    const nuxtRegistersUnheadVite = nuxt.options.future?.compatibilityVersion >= 5
      && nuxt.options.builder === '@nuxt/vite-builder'
    if (!nuxtRegistersUnheadVite && viteOpts !== false) {
      // Resolve from Nuxt's dependency tree so transforms match the renderer's Unhead.
      // Resolve minifier paths eagerly. Vite 8+ ships
      // rolldown/experimental and lightningcss as direct deps; older setups skip gracefully.
      const importPaths = nuxt.options.modulesDir.map(d => directoryToURL(d))
      const rolldownPath = resolveModulePath('rolldown/experimental', { try: true, from: importPaths })
      const lightningcssPath = resolveModulePath('lightningcss', { try: true, from: importPaths })
      const rolldownURL = rolldownPath ? pathToFileURL(rolldownPath).href : undefined
      const lightningcssURL = lightningcssPath ? pathToFileURL(lightningcssPath).href : undefined
      const hostImportPaths = [directoryToURL(dirname(resolveModulePath('nuxt/package.json', { from: importPaths })))]
      const vitePluginSource = resolveUnheadVitePluginSource({
        hostImportPaths,
        importPaths,
      }, resolveModulePath)
      const minify = {
        js: rolldownURL
          ? async (code: string) => {
            const { minify } = await import(rolldownURL) as { minify: (n: string, c: string) => Promise<{ code: string }> }
            return (await minify('inline.js', code)).code.trim()
          }
          : undefined,
        css: lightningcssURL
          ? async (code: string) => {
            const { transform } = await import(lightningcssURL) as { transform: (o: { filename: string, code: Uint8Array, minify: boolean }) => { code: Uint8Array } }
            return new TextDecoder().decode(transform({
              filename: 'inline.css',
              code: new TextEncoder().encode(code),
              minify: true,
            }).code).trim()
          }
          : undefined,
      }
      if (vitePluginSource._tag === 'missing-vue') {
        logger.warn('`treeShakeUseSeoMeta` requires `@unhead/vue` with the `/vite` export. Install Unhead v3 or disable `treeShakeUseSeoMeta`.')
      }
      else {
        addVitePlugin(async () => {
          const { Unhead } = await import(vitePluginSource.url) as { Unhead: (opts?: Record<string, any>) => any }
          return Unhead({ minify, ...viteOpts })
        }, {
          prepend: true,
        })
      }
    }
    if (config.automaticOgAndTwitterTags) {
      // Unhead's plugin re-export includes this file. Nitro can misplace its external SSR path.
      const minifyImports = ['unhead/minify', await resolvePath('unhead/minify')]
      nuxt.hook('nitro:config', (nitroConfig) => {
        if (nitroCompatibility._tag === 'nitro-v3') {
          const nitro3Config = nitroConfig as Omit<typeof nitroConfig, 'noExternals'> & { noExternals?: boolean | (string | RegExp)[] }
          if (nitro3Config.noExternals !== true) {
            nitro3Config.noExternals = [
              ...(Array.isArray(nitro3Config.noExternals) ? nitro3Config.noExternals : []),
              ...minifyImports,
            ]
          }
        }
        else {
          nitroConfig.externals ||= {}
          nitroConfig.externals.inline ||= []
          nitroConfig.externals.inline.push(...minifyImports)
        }
      })
      addPlugin({ src: resolve(appRuntimeDir, 'plugins', 'inferSeoMetaPlugin') })
    }

    if (config.mergeWithSiteConfig)
      addPlugin({ src: resolve(appRuntimeDir, 'plugins', 'siteConfig') })

    if (config.extendRouteRules)
      addPlugin({ src: resolve(appRuntimeDir, 'plugins', '0.routeRules') })

    if (config.fixRequiredAbsoluteMetaTagsLinks) {
      addPlugin({ src: resolve(appRuntimeDir, 'plugins', '1.absoluteImageUrls.server'), mode: 'server' })
      // in dev, also run on client so DevTools shows correct absolute URLs
      if (nuxt.options.dev)
        addPlugin({ src: resolve(appRuntimeDir, 'plugins', '1.absoluteImageUrls.server'), mode: 'client' })
    }

    if (!nuxt.options.dev && config.minify) {
      const minifyOpts = config.minify === true
        ? { build: true, runtime: true }
        : config.minify
      // runtime: Unhead ssr:render plugin for per-request minification
      if (minifyOpts.runtime !== false) {
        addPlugin({
          src: resolve(appRuntimeDir, 'plugins', 'minifyScripts.server'),
          mode: 'server',
        })
      }
      // build: esbuild/lightningcss for static head + nitro render:html plugin for prerendered routes
      if (minifyOpts.build !== false) {
        minifyStaticHead()
        // register as first nitro plugin so render:html hook runs before CSP hashing (e.g. nuxt-security)
        const minifyHtmlPlugin = resolve(runtimeDir, './server/plugins/minifyHtml')
        nuxt.hook('nitro:config', (nitroConfig) => {
          nitroConfig.plugins ||= []
          nitroConfig.plugins.unshift(minifyHtmlPlugin)
        })
      }
    }

    if (config.debug || nuxt.options.dev) {
      // expose resolved head config for devtools identity page
      const headConfig = nuxt.options.app.head as Record<string, any>
      nuxt.options.runtimeConfig['seo-utils-head'] = {
        link: (headConfig.link || []).filter((l: any) => l.rel === 'icon' || l.rel === 'apple-touch-icon'),
        meta: (headConfig.meta || []).filter((m: any) => {
          const name = m.name || m.property || ''
          return name.startsWith('og:image') || name.startsWith('twitter:image')
        }),
      }
      addServerHandler({
        route: '/__nuxt-seo-utils/debug.json',
        handler: resolve('./runtime/server/routes/__nuxt-seo-utils/debug'),
      })
    }

    if (!nuxt.options._prepare) {
      nuxt.hooks.afterEach((event) => {
        if (event.name !== 'nitro:config')
          return
        const [nitroConfig] = event.args
        const site = nuxt.options.site as { indexable?: boolean } | undefined
        const robots = (nuxt.options as typeof nuxt.options & { robots?: { indexable?: boolean } | false }).robots
        const diagnostics = validateRendering({
          ssr: nuxt.options.ssr,
          indexable: site?.indexable === false || (robots && robots.indexable === false) ? false : undefined,
          routeRules: defu(nitroConfig.routeRules, nuxt.options.routeRules),
        })
        if (diagnostics.length)
          logger.warn(`Rendering configuration issues:\n${diagnostics.map(d => `  ${formatRenderingDiagnostic(d)}`).join('\n')}`)
      })
    }

    if (config.validateAppHead) {
      // run once every module has contributed to the head and site config
      nuxt.hook('modules:done', () => {
        try {
          const userHead = collectUserAppHead(nuxt)
          // `seo.meta` is user authored too, so hold it to the same rules
          const seoMeta = unpackMeta(config.meta || {}) as Record<string, unknown>[]
          if (seoMeta.length)
            userHead.metaByLayer!.push(seoMeta)
          const siteConfig = useSiteConfig(nuxt)
          // Unhead's own tag rules already cover these tags. Its Vite plugin injects the
          // runtime ValidatePlugin on the client, which validates the resolved head, and
          // `app.head` reaches that head through Nuxt's `useHead` call. So only check what
          // Unhead cannot see: how the Nuxt config head lines up with site config, i18n,
          // and the per route tags this module owns.
          // `@nuxtjs/i18n` and `nuxt-i18n-micro` auto-install through optional module
          // dependencies, so a module match alone is not proof the user uses i18n.
          // Only treat i18n as present when a user layer actually configures it.
          const hasUserI18n = hasI18n && (nuxt.options._layers || []).some(layer => Boolean((layer.config as { i18n?: unknown } | undefined)?.i18n))
          const diagnostics = validateAppHead({
            head: userHead,
            siteConfig: {
              name: siteConfig.name,
              url: siteConfig.url,
              description: siteConfig.description,
              defaultLocale: siteConfig.defaultLocale,
            },
            hasI18n: hasUserI18n,
            hasRobotsModule: hasNuxtModule('@nuxtjs/robots', nuxt),
            defaultsActive: config.automaticDefaults,
            mergeWithSiteConfig: config.mergeWithSiteConfig,
          })
          if (!diagnostics.length)
            return
          const lines = diagnostics.map(d => `  ${d.level === 'info' ? '·' : '✖'} ${formatAppHeadDiagnostic(d)}`)
          const message = `Found ${diagnostics.length} issue${diagnostics.length > 1 ? 's' : ''} in your Nuxt config head.\n${lines.join('\n')}\n  Set \`seo: { validateAppHead: false }\` to turn off this check.`
          if (diagnostics.some(d => d.level !== 'info'))
            logger.warn(message)
          else
            logger.info(message)
        }
        catch (e) {
          // a check must never fail the build, so report the miss and move on
          logger.warn(`Skipped the head config check. ${e}`)
        }
      })
    }

    if (nuxt.options.dev) {
      setupDevToolsUI(resolve, nuxt)
    }
  },
})
