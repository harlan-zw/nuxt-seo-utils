import type { NuxtLinkProps } from 'nuxt/app'
import type { MaybeRefOrGetter, Ref } from 'vue'
import type { RouteMeta } from 'vue-router'
import { defu } from 'defu'
import { fixSlashes } from 'nuxt-site-config/urls'
import { useNuxtApp, useRoute, useRouter, useRuntimeConfig, useState } from 'nuxt/app'
import { decode, withoutTrailingSlash } from 'ufo'
import {
  computed,
  getCurrentInstance,
  inject,
  onScopeDispose,
  onUnmounted,
  provide,
  ref,
  toRaw,
  toValue,
  watch,
} from 'vue'
import { defineBreadcrumb, useSchemaOrg } from '#seo-utils-schema'
import { useSiteConfig } from '#site-config/app/composables/useSiteConfig'
import { createSitePathResolver } from '#site-config/app/composables/utils'
import { pathBreadcrumbSegments, resolveBreadcrumbRoot } from '../../shared/breadcrumbs'
import { normaliseCanonicalUrl } from '../../shared/canonicalUrl'
import { resolveI18nMessage } from '../../shared/i18n'
import { useI18n as useI18nPolyfill } from './polyfills'

interface NuxtUIBreadcrumbItem extends NuxtLinkProps {
  label: string
  labelClass?: string
  icon?: string
  iconClass?: string
  as?: string
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  active?: boolean
  exact?: boolean
  exactQuery?: boolean
  exactMatch?: boolean
  inactiveClass?: string
  [key: string]: any
}

export interface BreadcrumbProps {
  /**
   * Generate the breadcrumbs based on a different path than the current route.
   */
  path?: MaybeRefOrGetter<string>
  /**
   * The id of the breadcrumb list. It's recommended to provide a unique
   * id when adding multiple breadcrumb lists to the same page.
   */
  id?: string
  /**
   * Append additional breadcrumb items to the end of the list. This is applied
   * after the `overrides` option.
   */
  append?: MaybeRefOrGetter<BreadcrumbItemProps[]>
  /**
   * Prepend additional breadcrumb items to the start of the list. This is applied
   * after the `overrides` option.
   */
  prepend?: MaybeRefOrGetter<BreadcrumbItemProps[]>
  /**
   * Override any of the breadcrumb items based on the index.
   */
  overrides?: MaybeRefOrGetter<(BreadcrumbItemProps | false | undefined)[]>
  /**
   * Should the schema.org breadcrumb be generated.
   * @default true
   */
  schemaOrg?: boolean
  /**
   * The Aria Label for the breadcrumbs.
   * You shouldn't need to change this.
   *
   * @default 'Breadcrumbs'
   */
  ariaLabel?: string
  /**
   * Should the current breadcrumb item be shown.
   *
   * @default false
   */
  hideCurrent?: MaybeRefOrGetter<boolean>
  /**
   * Should the root breadcrumb be shown.
   */
  hideRoot?: MaybeRefOrGetter<boolean>
  /**
   * Should breadcrumb items with non-existing path be shown.
   *
   * By default, every path segments will be present in breadcrumb list even if there is no corresponding page for such segment.
   *
   * @default false
   */
  hideNonExisting?: MaybeRefOrGetter<boolean>
  /**
   * The root segment of the breadcrumb list.
   *
   * By default, this will be `/`, unless you're using Nuxt I18n with a prefix strategy.
   */
  rootSegment?: string
}

export type ResolvedBreadcrumbProps = {
  [key in keyof BreadcrumbProps]: BreadcrumbProps[key] extends MaybeRefOrGetter<infer T> ? T : BreadcrumbProps[key]
}

export interface BreadcrumbItemProps extends NuxtUIBreadcrumbItem {
  /** Whether the breadcrumb item represents the aria-current. */
  current?: boolean
  /**
   * The type of current location the breadcrumb item represents, if `isCurrent` is true.
   * @default 'page'
   */
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | boolean | 'true' | 'false'
  to?: string
  ariaLabel?: string
  separator?: boolean | string
  class?: (string | string[] | undefined)[] | string
  /**
   * @internal
   */
  _props?: {
    first: boolean
    last: boolean
  }
}

function withoutQuery(path: string): string {
  return path.split('?')[0] || ''
}

const TITLE_CASE_RE = /\w\S*/g

function titleCase(s: string): string {
  return s
    .replaceAll('-', ' ')
    .replace(TITLE_CASE_RE, w => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase())
}

const BreadcrumbCtx = Symbol('BreadcrumbCtx')

/**
 * Generate an automatic breadcrumb list that helps users to navigate between pages.
 *
 * - Integrates with [Nuxt Schema.org](/schema-org/getting-started/installation) to generate [BreadcrumbList](https://schema.org/BreadcrumbList) structured data.
 * - Integrates with [Nuxt I18n](https://i18n.nuxtjs.org/) to generate localized breadcrumbs.
 *
 * @see https://github.com/harlan-zw/nuxt-seo/blob/main/src/runtime/nuxt/composables/useBreadcrumbItems.ts
 * @docs https://nuxtseo.com/nuxt-seo/api/breadcrumbs
 */
export function useBreadcrumbItems(_options: BreadcrumbProps = {}): Ref<BreadcrumbItemProps[]> {
  const nuxtApp = useNuxtApp()
  const vm = getCurrentInstance()
  // id must be a string representation not a vm uid as SSR -> Client uid does not match
  const id = `${_options.id || 'breadcrumb'}`
  const uid = `${vm?.uid || 0}`
  const parentChain: number[] = []
  let parent = vm?.parent
  while (parent) {
    parentChain.push(parent.uid || 0)
    parent = parent.parent
  }
  const pauseUpdates = ref(import.meta.client && nuxtApp.isHydrating)
  let stateRef: Ref<Record<string, BreadcrumbProps>> | null = null
  if (vm) {
    stateRef = inject(BreadcrumbCtx, null)
    if (!stateRef) {
      stateRef = ref({})
      provide(BreadcrumbCtx, stateRef)
    }
    const state = stateRef.value
    state[uid] = _options
    stateRef.value = state
    onUnmounted(() => {
      const state = toRaw(stateRef!.value)
      delete state[uid]
      stateRef!.value = state
    })
    if (import.meta.client) {
      const _: any[] = []
      // pause dom updates until page is ready and between page transitions
      _.push(nuxtApp.hooks.hook('page:start', () => {
        pauseUpdates.value = true
      }))
      _.push(nuxtApp.hooks.hook('page:finish', () => {
        if (!nuxtApp.isHydrating) {
          pauseUpdates.value = false
        }
      }))
      // unpause on error
      _.push(nuxtApp.hooks.hook('app:error', () => {
        pauseUpdates.value = false
      }))
      // unpause the DOM once the mount suspense is resolved
      _.push(nuxtApp.hooks.hook('app:suspense:resolve', () => {
        pauseUpdates.value = false
      }))
      onScopeDispose(() => {
        _.forEach(hook => hook?.())
        _.length = 0
      })
    }
  }
  const route = useRoute()
  const router = useRouter()
  const i18n = (nuxtApp as typeof nuxtApp & { $i18n?: ReturnType<typeof useI18nPolyfill> }).$i18n || useI18nPolyfill()
  const siteResolver = createSitePathResolver({
    canonical: true,
    absolute: true,
  })
  const lastBreadcrumbs = useState<BreadcrumbItemProps[]>(`nuxt-seo:breadcrumb:${id}`, () => [])
  const siteConfig = useSiteConfig()
  const items = computed(() => {
    if (import.meta.client && pauseUpdates.value) {
      return lastBreadcrumbs.value
    }
    const state = toValue(stateRef) || {}
    const optionStack = [...parentChain, uid]
      .map(parentId => state[parentId])
      .filter(Boolean) as BreadcrumbProps[]
    const flatOptions = optionStack.reduce((acc, _cur) => {
      const cur: typeof _cur = {}
      Object.entries(_cur).forEach(([key, value]) => {
        cur[key as keyof typeof cur] = toValue(value)
      })
      acc.hideRoot = typeof cur.hideRoot === 'undefined' ? acc.hideRoot : cur.hideRoot
      acc.hideCurrent = typeof cur.hideCurrent === 'undefined' ? acc.hideCurrent : cur.hideCurrent
      acc.hideNonExisting = typeof cur.hideNonExisting === 'undefined' ? acc.hideNonExisting : cur.hideNonExisting
      acc.rootSegment = acc.rootSegment || cur.rootSegment
      acc.path = acc.path || cur.path
      acc.overrides = acc.overrides || []
      const overrides = toRaw(toValue(cur.overrides))
      if (overrides) {
        overrides.forEach((item, index) => {
          if (item !== undefined) {
            // @ts-expect-error untyped
            acc.overrides![index] = toRaw(toValue(item))
          }
        })
      }
      // join all append and prepend
      const prepend = toRaw(toValue(cur.prepend))
      const append = toRaw(toValue(cur.append))
      if (prepend && prepend.length) {
        // @ts-expect-error untyped
        acc.prepend = [...(acc.prepend || []), ...prepend.map(m => toRaw(toValue(m)))].filter(Boolean)
      }
      if (append && append.length)
        acc.append = [...(acc.append || []), ...append.map(m => toRaw(toValue(m)))].filter(Boolean)
      return acc
    }, {}) as Required<ResolvedBreadcrumbProps>

    let rootNode = flatOptions.rootSegment || '/'
    if (i18n) {
      rootNode = resolveBreadcrumbRoot(rootNode, {
        locale: toValue(i18n.locale),
        defaultLocale: toValue(i18n.defaultLocale),
        strategy: i18n.strategy,
      })
    }
    const current = withoutQuery(withoutTrailingSlash(flatOptions.path || toRaw(route)?.path || rootNode)) || ''
    // apply overrides
    const segments = pathBreadcrumbSegments(current, rootNode)
      .map((path, index) => {
        let item = <BreadcrumbItemProps> {
          to: path,
        }
        const override = flatOptions.overrides?.[index]
        if (typeof override !== 'undefined') {
          if (override === false)
            return false
          item = defu(override as any as BreadcrumbItemProps, item)
        }
        return item
      })

    // apply prepends and appends
    segments.unshift(...(flatOptions.prepend || []))
    segments.push(...(flatOptions.append || []))
    return (segments.filter(Boolean) as BreadcrumbItemProps[])
      .map((item) => {
        let fallbackLabel = titleCase(decode(String((item.to || '').split('/').pop())))
        let fallbackAriaLabel = ''
        const route = item.to ? router.resolve(item.to as string)?.matched?.at(-1) : null
        if (route) {
          const routeMeta = (route?.meta || {}) as RouteMeta & { title?: string, breadcrumbLabel: string, breadcrumbTitle: string }
          // merge with the route meta
          if (routeMeta.breadcrumb) {
            item = defu(item, routeMeta.breadcrumb)
          }
          const routeName = String(route.name).split('___')?.[0]
          if (routeName === 'index') {
            fallbackLabel = 'Home'
          }
          fallbackLabel = routeMeta.breadcrumbLabel || routeMeta.breadcrumbTitle || routeMeta.title || fallbackLabel
          fallbackLabel = resolveI18nMessage(i18n, `breadcrumb.items.${routeName}.label`) ?? fallbackLabel
          fallbackAriaLabel = resolveI18nMessage(i18n, `breadcrumb.items.${routeName}.ariaLabel`) ?? fallbackAriaLabel
        }
        else if (flatOptions.hideNonExisting) {
          return false
        }

        // allow opt-out of label normalise with `false` value
        item.label = item.label || fallbackLabel
        item.ariaLabel = item.ariaLabel || fallbackAriaLabel || item.label
        // mark the current based on the options
        item.current = item.current || item.to === current
        if (flatOptions.hideCurrent && item.current)
          return false
        return item
      })
      .map((m) => {
        if (m && m.to) {
          m.to = fixSlashes(siteConfig.trailingSlash, m.to)
          // normalise the root the same way, otherwise `/docs/` never matches `/docs`
          if (m.to === fixSlashes(siteConfig.trailingSlash, rootNode) && flatOptions.hideRoot)
            return false
        }
        return m
      })
      .filter(Boolean) as BreadcrumbItemProps[]
  })

  watch(() => items.value, (newItems) => {
    if (!pauseUpdates.value) {
      lastBreadcrumbs.value = newItems
    }
  }, { immediate: true, flush: 'sync' })

  const schemaOrgEnabled = typeof _options.schemaOrg === 'undefined' ? true : _options.schemaOrg
  if ((import.meta.server || import.meta.env?.NODE_ENV === 'test') && schemaOrgEnabled) {
    const { canonicalLowercase } = useRuntimeConfig().public['seo-utils'] as { canonicalLowercase: boolean }
    // Item URLs name pages, so they follow the canonical rules. The `to` links stay as authored.
    const schemaItemUrl = (to: string) => normaliseCanonicalUrl(toValue(siteResolver(to)), {
      lowercase: canonicalLowercase,
      locale: toValue(siteConfig.currentLocale) || toValue(siteConfig.defaultLocale),
    })
    useSchemaOrg([
      defineBreadcrumb({
        '@id': `#${id}`,
        'itemListElement': computed(() => items.value.map(item => ({
          name: item.label || item.ariaLabel,
          item: item.to ? schemaItemUrl(String(item.to)) : undefined,
        }))),
      }),
    ])
  }
  return items
}
