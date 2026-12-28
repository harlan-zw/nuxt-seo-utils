import { defineNuxtPlugin, injectHead, useError } from 'nuxt/app'
import { unref } from 'vue'
import { createSitePathResolver } from '#site-config/app/composables/utils'
import { ABSOLUTE_URL_RE, getUnsupportedSocialImageFormat } from '../../shared/socialImage'

// Link preview crawlers only follow absolute URLs in these tags.
const ABSOLUTE_URL_PROPERTIES = new Set([
  'og:image',
  'og:image:url',
  'og:image:secure_url',
  'og:video',
  'og:video:url',
  'og:video:secure_url',
  'og:audio',
  'og:audio:url',
  'og:audio:secure_url',
])
const ABSOLUTE_URL_NAMES = new Set(['twitter:image', 'twitter:image:src'])
const SOCIAL_IMAGE_PROPERTIES = new Set(['og:image', 'og:image:url', 'og:image:secure_url'])
const SOCIAL_IMAGE_NAMES = new Set(['twitter:image', 'twitter:image:src'])
const warnedSocialImages = import.meta.dev ? new Set<string>() : undefined

export default defineNuxtPlugin({
  enforce: 'post',
  setup(nuxtApp) {
    const err = useError()
    if (nuxtApp?.ssrContext && err.value)
      return

    const head = injectHead()
    // something quite wrong
    if (!head)
      return

    const resolver = createSitePathResolver({
      withBase: true,
      absolute: true,
      canonical: true,
    })
    head.use({
      key: 'absoluteImageUrls',
      hooks: {
        'tags:resolve': ({ tags }) => {
          if (err.value)
            return
          // iterate through tags that require absolute URLs and add the host base
          for (const tag of tags) {
            if (tag.tag !== 'meta')
              continue
            const property = tag.props.property
            const name = tag.props.name
            if (!ABSOLUTE_URL_PROPERTIES.has(property) && !ABSOLUTE_URL_NAMES.has(name))
              continue
            if (typeof tag.props.content !== 'string' || !tag.props.content.trim())
              continue
            if (!tag.props.content.startsWith('http') && !tag.props.content.startsWith('//'))
              tag.props.content = unref(resolver(tag.props.content))

            if (import.meta.dev && warnedSocialImages && (SOCIAL_IMAGE_PROPERTIES.has(property) || SOCIAL_IMAGE_NAMES.has(name))) {
              const content = tag.props.content
              if (typeof content !== 'string' || !content.trim())
                continue
              const tagKey = property || name
              if (!ABSOLUTE_URL_RE.test(content)) {
                const key = `relative:${content}`
                if (!warnedSocialImages.has(key)) {
                  warnedSocialImages.add(key)
                  console.warn(`[nuxt-seo-utils] \`${tagKey}\` is "${content}" and remains relative. Crawlers need an absolute URL. Set \`site.url\`.`)
                }
              }
              const format = getUnsupportedSocialImageFormat(content)
              if (format) {
                const key = `format:${content}`
                if (!warnedSocialImages.has(key)) {
                  warnedSocialImages.add(key)
                  console.warn(`[nuxt-seo-utils] \`${tagKey}\` is "${content}". Social crawlers reject ${format.toUpperCase()} images. Use PNG, JPEG, or WebP instead.`)
                }
              }
            }
          }
        },
      },
    })
  },
})
