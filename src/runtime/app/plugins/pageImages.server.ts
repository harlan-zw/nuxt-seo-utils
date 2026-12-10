import type { UseSeoMetaInput } from '@unhead/vue/types'
import { defineNuxtPlugin, useRequestEvent, useSeoMeta } from 'nuxt/app'

export default defineNuxtPlugin((nuxtApp) => {
  if (nuxtApp.payload?.error)
    return
  // Keep file fallbacks outside the shared route-rule payload. Register before
  // authored route rules and page setup so either can override these images.
  // Nitro 3 sets `routeRules`. Nitro 2 and its compatibility layer set `_nitro.routeRules`.
  const context = useRequestEvent()?.context as { routeRules?: Record<string, unknown>, _nitro?: { routeRules?: Record<string, unknown> } } | undefined
  const rules = context?.routeRules ?? context?._nitro?.routeRules
  const images = rules?._seoUtilsPageImages as UseSeoMetaInput | undefined
  if (images)
    useSeoMeta(images)
})
