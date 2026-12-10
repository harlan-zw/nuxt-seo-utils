import type { Nuxt } from '@nuxt/schema'
import fs from 'node:fs'
import { getLayerDirectories, useNuxt } from '@nuxt/kit'
import { defu } from 'defu'
import { basename, dirname, resolve } from 'pathe'
import { glob } from 'tinyglobby'
import { joinURL } from 'ufo'
import { classifySocialImageFilename, isMetaTagFile, MetaTagFileDeepGlobs } from '../const.ts'
import { generateNuxtPageFromFile } from '../pageUtils.ts'
import { getImageMeta } from '../util.ts'
import { classifyIconFilename } from './iconAssets.ts'

const DIR_SUFFIX_RE = /\/_dir$/

interface GeneratedRouteRule {
  head: {
    link: Array<Record<string, string | undefined>>
  }
  // One image object per property. Nitro merges every matching route rule with defu,
  // which concatenates arrays: `/about` and `/about/**` both match `/about`.
  seoMeta: Partial<Record<'ogImage' | 'twitterImage', Record<string, unknown>>>
}

function addGeneratedRouteRule(nuxt: Nuxt, route: string, generatedRule: GeneratedRouteRule, serverOnlySocialImages: boolean): void {
  nuxt.options.routeRules ||= {}
  nuxt.options.nitro.routeRules ||= {}
  const routeRules = nuxt.options.routeRules as unknown as Record<string, Record<string, unknown> | undefined>
  const rule = structuredClone(serverOnlySocialImages ? { head: generatedRule.head } : generatedRule) as unknown as Record<string, unknown>
  routeRules[route] = defu(routeRules[route], rule)

  const nitroRouteRules = nuxt.options.nitro.routeRules as unknown as Record<string, Record<string, unknown> | undefined>
  if (nitroRouteRules !== routeRules)
    nitroRouteRules[route] = defu(nitroRouteRules[route], structuredClone(rule))
  if (serverOnlySocialImages) {
    nitroRouteRules[route] = defu(nitroRouteRules[route], {
      _seoUtilsPageImages: structuredClone(generatedRule.seoMeta),
    })
  }
}

export default async function generateTagsFromPageDirImages(nuxt: Nuxt = useNuxt(), serverOnlySocialImages = false): Promise<void> {
  const pagesDirs = getLayerDirectories(nuxt)
    .map(layer => layer.appPages)
    .filter(dir => fs.existsSync(dir))

  const appendRouteRules: Record<string, GeneratedRouteRule> = {}
  const registeredFiles = new Set<string>()
  const devMiddlewareMap: Record<string, string> = {}
  const nitroOutputMap: { src: string, dest: string }[] = []

  for (const pagesDir of pagesDirs) {
    const files = (await glob(MetaTagFileDeepGlobs, { cwd: pagesDir, onlyFiles: true }))
      .filter(file => isMetaTagFile(basename(file)))
      .sort()

    for (const file of files) {
      const fileName = basename(file)
      let { path } = generateNuxtPageFromFile(resolve(pagesDir, dirname(file)), pagesDir)
      if (path.endsWith('/_dir'))
        path = path.replace(DIR_SUFFIX_RE, '')

      const registrationKey = `${path}:${fileName}`
      if (registeredFiles.has(registrationKey))
        continue
      registeredFiles.add(registrationKey)

      const routeAssetPath = joinURL(path, fileName)
      const href = joinURL(nuxt.options.app.baseURL, routeAssetPath)
      const iconRel = classifyIconFilename(fileName)
      const meta = await getImageMeta(pagesDir, file, iconRel !== undefined)
      const routeRule = appendRouteRules[path] ||= { head: { link: [] }, seoMeta: {} }

      if (iconRel) {
        routeRule.head.link.push({
          rel: iconRel,
          type: String(meta.type),
          href,
          sizes: String(meta.sizes),
          media: meta.media ? String(meta.media) : undefined,
        })
      }
      else {
        const property = classifySocialImageFilename(fileName)
        // the first file wins when a directory holds two images for one property
        if (!property || routeRule.seoMeta[property])
          continue
        // An empty alt renders no tag. It stops defu from merging a parent route's alt
        // into a nested route's image.
        routeRule.seoMeta[property] = { url: href, ...meta, alt: meta.alt || '', sizes: undefined }
      }
      devMiddlewareMap[routeAssetPath] = resolve(pagesDir, file)
      nitroOutputMap.push({
        src: resolve(pagesDir, file),
        dest: routeAssetPath.slice(1),
      })
    }
  }

  for (const [route, rule] of Object.entries(appendRouteRules)) {
    addGeneratedRouteRule(nuxt, route, rule, serverOnlySocialImages)
    if (route !== '/')
      addGeneratedRouteRule(nuxt, `${route}/**`, rule, serverOnlySocialImages)
  }

  if (nuxt.options.dev) {
    nuxt.hooks.hook('nitro:config', async (nitroConfig) => {
      nitroConfig.virtual!['#seo-utils-virtual/pageDirImages'] = `export const fileMapping = ${JSON.stringify(devMiddlewareMap)}`
    })
  }

  if (nuxt.options.dev || !nitroOutputMap.length)
    return

  // Nitro lists public assets in its manifest when it copies them. Nitro 3 fires
  // `nitro:build:public-assets` after the manifest, so a copy in that hook is never served.
  // A staging directory registered as a public asset directory works on Nitro 2 and 3.
  const stagingDir = resolve(nuxt.options.buildDir, 'seo-utils/page-images')
  // `nuxt build` clears the build directory after module setup, so stage the files when the build starts.
  nuxt.hooks.hook('build:before', () => {
    fs.rmSync(stagingDir, { recursive: true, force: true })
    for (const { src, dest } of nitroOutputMap) {
      const resolvedDest = resolve(stagingDir, dest)
      fs.mkdirSync(dirname(resolvedDest), { recursive: true })
      fs.copyFileSync(src, resolvedDest)
    }
  })
  nuxt.hooks.hook('nitro:config', (nitroConfig) => {
    // Appended after the app public directory, so a file in `public/` wins.
    nitroConfig.publicAssets ||= []
    nitroConfig.publicAssets.push({ dir: stagingDir, maxAge: 0 })
  })
}
