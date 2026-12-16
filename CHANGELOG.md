## 9.2.1

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.2.0...v9.2.1)

- Nuxt 5: SEO Utils no longer infers `twitter:card`. Set `seo.automaticTwitterTags: true` to opt in. [#237](https://github.com/harlan-zw/nuxt-seo-utils/pull/237)
- Docs: the Unhead links in the introduction point to the current guides. [#236](https://github.com/harlan-zw/nuxt-seo-utils/pull/236)

## 9.2.0

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.1.2...v9.2.0)

- The default `og:locale` drops script subtags and upper-cases the territory. `zh-Hant-TW` becomes `zh_TW`. A locale without a territory, such as `sr-Latn` or `zh-Hant`, now gets no tag. [#231](https://github.com/harlan-zw/nuxt-seo-utils/pull/231)
- Canonical URLs now lowercase percent-encoded non-ASCII characters. `/CAF%C3%89` and `/café` now share one canonical. Paths that are already lowercase keep their canonical. [#215](https://github.com/harlan-zw/nuxt-seo-utils/pull/215)
- Fallback titles and breadcrumb labels decode non-ASCII slugs. [#213](https://github.com/harlan-zw/nuxt-seo-utils/pull/213)
- `hideRoot` works with `trailingSlash: true`. [#214](https://github.com/harlan-zw/nuxt-seo-utils/pull/214)
- Nuxt 5: route rule `head` and `seoMeta` render again, and page directory images such as `pages/og-image.png` are served. [#225](https://github.com/harlan-zw/nuxt-seo-utils/pull/225), [#227](https://github.com/harlan-zw/nuxt-seo-utils/pull/227)
- CSS minification keeps descendant spaces before pseudo selectors. [#222](https://github.com/harlan-zw/nuxt-seo-utils/pull/222)
- Docs: `validateAppHead` is documented. Pagination canonical advice now follows Google. [#216](https://github.com/harlan-zw/nuxt-seo-utils/pull/216), [#224](https://github.com/harlan-zw/nuxt-seo-utils/pull/224), [#230](https://github.com/harlan-zw/nuxt-seo-utils/pull/230), [#233](https://github.com/harlan-zw/nuxt-seo-utils/pull/233)

Thanks [@tberk](https://github.com/tberk) for the slug decoding, `hideRoot`, canonical and docs fixes.

## 9.1.2

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.1.1...v9.1.2)

- Avoid compiling URL-derived fallback labels as vue-i18n messages in `useBreadcrumbItems` and `useFallbackTitle`. [#208](https://github.com/harlan-zw/nuxt-seo-utils/pull/208)

## 9.1.1

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.1.0...v9.1.1)

- Skip SSR SEO meta derivation on Nuxt error pages while keeping `<title>`, `<html lang>`, and client `clearError()` recovery intact. [#205](https://github.com/harlan-zw/nuxt-seo-utils/pull/205)

## 9.1.0

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.0.2...v9.1.0)

- Enable `seo.serverOnlyCrawlerDefaults` to keep generated descriptions, canonical links and social tags in server HTML and shrink the client bundle. It applies to production SSR builds and is off by default. Leave it off if those defaults must update during client navigation. [#200](https://github.com/harlan-zw/nuxt-seo-utils/pull/200)
- Resolve relative Open Graph video and audio URLs against the site URL so link previews can read them. [#197](https://github.com/harlan-zw/nuxt-seo-utils/pull/197)
- Keep generated redirect rules out of Nitro request config to reduce work on regular SSR requests. [Redirect optimization](https://github.com/harlan-zw/nuxt-seo-utils/commit/ead1f35)
- Preserve Nuxt config types when the debug route is enabled. [#191](https://github.com/harlan-zw/nuxt-seo-utils/pull/191)
- If your project pins `unhead` or `@unhead/vue` directly, update it to 3.5.0 or later in the 3.x series. [#201](https://github.com/harlan-zw/nuxt-seo-utils/pull/201)
- Require Site Config 5.0.4 or later in the 5.x series.

## 9.0.2

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.0.1...v9.0.2)

- chore(deps): update dependencies, opt compat5 fixture out of i18n (#189) ([fefd8be](https://github.com/harlan-zw/nuxt-seo-utils/commit/fefd8be1d987213f3fce43b9c36557dce4781011))
- fix(types): preserve Nuxt config augmentations (#186) ([571bc28](https://github.com/harlan-zw/nuxt-seo-utils/commit/571bc28e5c8b2cfae11f22aa73f30e444a00676e))
- fix(minify): preserve Vue-rendered app HTML during prerender (#193) ([a247112](https://github.com/harlan-zw/nuxt-seo-utils/commit/a247112818e073ed1feeb08c9188cefb588407b0))
- fix(minify): keep JSON escapes in inline scripts (#194) ([be88bfa](https://github.com/harlan-zw/nuxt-seo-utils/commit/be88bfa5c03423c4f0956fa93f2ba351de2f3e52))

## 9.0.1

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v9.0.0...v9.0.1)

- fix: read the canonical redirect host from headers (#182) ([920d7c8](https://github.com/harlan-zw/nuxt-seo-utils/commit/920d7c87c449e0088ceea5560e5422374555f3cf))

## 9.0.0

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.6.1...v9.0.0)

- fix(ci): skip release publish when the tag version is already on npm (#163) ([97a5af9](https://github.com/harlan-zw/nuxt-seo-utils/commit/97a5af9a1dceeb7b2fc9b81e2c999274e08e9c14))
- docs: add the module icon and unify the README badges (#162) ([42865a5](https://github.com/harlan-zw/nuxt-seo-utils/commit/42865a55e9f70133e51a7e31ff8dbb11e36c419e))
- feat!: require Nuxt 4.6 and use native server APIs (#161) ([9f65089](https://github.com/harlan-zw/nuxt-seo-utils/commit/9f65089fd379f042d8c2de5cdb918400cb29f9d9))
- chore: restore original CI and defer the release bump (#164) ([3a104d0](https://github.com/harlan-zw/nuxt-seo-utils/commit/3a104d0339d831d07ca1be51de2769417071303b))
- chore: schedule weekly package maintenance (#165) ([01aba2a](https://github.com/harlan-zw/nuxt-seo-utils/commit/01aba2a0f8f622d122759f0136ed3e852ecc4540))
- perf: make Sharp opt-in and preserve dynamic JavaScript (#168) ([d0dc0e4](https://github.com/harlan-zw/nuxt-seo-utils/commit/d0dc0e4bf5ec23dcca7623c827ff5b3d3ae3a752))
- perf: reduce derived metadata allocations (#169) ([1a53650](https://github.com/harlan-zw/nuxt-seo-utils/commit/1a536502294a541ea2d2f5a3ad4a980c5808ea47))
- docs(seo-utils): explain waiting after canonical edits (#171) ([d679da8](https://github.com/harlan-zw/nuxt-seo-utils/commit/d679da8e95b83ff750415ab248aeb563f51a5f43))
- feat(ssr): warn about indexable client-rendered pages (#170) ([3644935](https://github.com/harlan-zw/nuxt-seo-utils/commit/3644935e5622b8cba60116f773541933f25179f0))
- fix(skills): align metadata with the Agent Skills spec (#172) ([25fe6af](https://github.com/harlan-zw/nuxt-seo-utils/commit/25fe6af5f196c2b3a29f7b822994e436fdafac4e))
- refactor: use native site config dependencies (#173) ([e557ed5](https://github.com/harlan-zw/nuxt-seo-utils/commit/e557ed52fde59ad694b5da0856b2f8c6bbf969e5))
- docs: add v9 release notes and update launch docs (#174) ([82b90dc](https://github.com/harlan-zw/nuxt-seo-utils/commit/82b90dc69dfaabd116eef15e5fb66f60b728b92e))
- ci: let the reusable workflow skip docs-only jobs (#177) ([3d481c2](https://github.com/harlan-zw/nuxt-seo-utils/commit/3d481c2b1e47791c7bf1ac4e92f02367cb67e7fc))
- feat: add seo.redirects for moved and gone URLs (#176) ([627df70](https://github.com/harlan-zw/nuxt-seo-utils/commit/627df704f1d72ee34e4c88645c69560f55e94993))

## 8.6.1

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.6.0...v8.6.1)

- chore(ci): remove the docs deploy dispatch (#158) ([46f3a3e](https://github.com/harlan-zw/nuxt-seo-utils/commit/46f3a3ee080c7aabb3186700d4546dbf599a9436))
- fix(nuxt5): use portable Nuxt app imports (#159) ([4ebf3f3](https://github.com/harlan-zw/nuxt-seo-utils/commit/4ebf3f3ba50db1c1751bcecd3141cf2faa1e7d0d))

## 8.5.2

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.5.1...v8.5.2)

- fix(i18n): resolve fallback titles from useNuxtApp().$i18n in plugins (#147) ([8b43423](https://github.com/harlan-zw/nuxt-seo-utils/commit/8b4342308aefac64f426c5156d0da6b6bc52176a))

## 8.5.1

[Compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.5.0...v8.5.1)

- fix(page-dir-images): resolve pages dir against layer srcDir (#144) ([f57bb13](https://github.com/harlan-zw/nuxt-seo-utils/commit/f57bb134fba6bc1d59c0662d51e77fb0df77b51a))

# Changelog


## v8.4.3...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.4.3...main)

### 🚀 Enhancements

- Validate the Nuxt config head ([#141](https://github.com/harlan-zw/nuxt-seo-utils/pull/141))
- Allow disabling automatic Twitter tags ([#142](https://github.com/harlan-zw/nuxt-seo-utils/pull/142))

### 🏡 Chore

- Bump ([84e2eab](https://github.com/harlan-zw/nuxt-seo-utils/commit/84e2eab))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.4.2...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.4.2...main)

### 🩹 Fixes

- Make the absolute image tags:resolve hook synchronous ([#139](https://github.com/harlan-zw/nuxt-seo-utils/pull/139))

### 🏡 Chore

- Adopt eslint-plugin-harlanzw base config ([#136](https://github.com/harlan-zw/nuxt-seo-utils/pull/136))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.4.1...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.4.1...main)

### 🩹 Fixes

- Replace vulnerable image parser ([#135](https://github.com/harlan-zw/nuxt-seo-utils/pull/135))

### 🏡 Chore

- Bump ([8f9438f](https://github.com/harlan-zw/nuxt-seo-utils/commit/8f9438f))
- Bump ([06859a6](https://github.com/harlan-zw/nuxt-seo-utils/commit/06859a6))
- Bump ([481a1ca](https://github.com/harlan-zw/nuxt-seo-utils/commit/481a1ca))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.4.0...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.4.0...main)

### 🔥 Performance

- Make runtime minification opt-in ([#134](https://github.com/harlan-zw/nuxt-seo-utils/pull/134))

### 🏡 Chore

- Bump ([c990aa4](https://github.com/harlan-zw/nuxt-seo-utils/commit/c990aa4))
- Bump ([5823242](https://github.com/harlan-zw/nuxt-seo-utils/commit/5823242))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.3.3...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.3.3...main)

### 🚀 Enhancements

- **ci:** Add package size reporting ([#129](https://github.com/harlan-zw/nuxt-seo-utils/pull/129))
- Switch icons with app color mode ([#133](https://github.com/harlan-zw/nuxt-seo-utils/pull/133))

### 🩹 Fixes

- Resolve Unhead Vite plugin from host tree ([#128](https://github.com/harlan-zw/nuxt-seo-utils/pull/128))
- Support Nitro 3 runtime APIs ([#127](https://github.com/harlan-zw/nuxt-seo-utils/pull/127))
- Use shared Nitro fetch alias ([#130](https://github.com/harlan-zw/nuxt-seo-utils/pull/130))
- **i18n:** Resolve localized breadcrumb roots ([#132](https://github.com/harlan-zw/nuxt-seo-utils/pull/132))
- Emit accurate favicon metadata ([#131](https://github.com/harlan-zw/nuxt-seo-utils/pull/131))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.3.2...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.3.2...main)

### 🔥 Performance

- Make Unhead bundler an optional peer ([#125](https://github.com/harlan-zw/nuxt-seo-utils/pull/125))

### 🏡 Chore

- Code cleanup sweep ([#123](https://github.com/harlan-zw/nuxt-seo-utils/pull/123))
- Adopt nuxtseo-shared 5.3.4 APIs ([#124](https://github.com/harlan-zw/nuxt-seo-utils/pull/124))
- Bump ([2aed8e6](https://github.com/harlan-zw/nuxt-seo-utils/commit/2aed8e6))
- Bump ([10a3b11](https://github.com/harlan-zw/nuxt-seo-utils/commit/10a3b11))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.3.1...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.3.1...main)

### 🔥 Performance

- **devtools:** Move nuxtseo-layer-devtools to dev dep ([#119](https://github.com/harlan-zw/nuxt-seo-utils/pull/119))

### 🩹 Fixes

- **lint:** Use catalog specifiers for overridden vue/unhead deps ([d8ef47c](https://github.com/harlan-zw/nuxt-seo-utils/commit/d8ef47c))

### 📖 Documentation

- Content audit sweep (grammar, links, structure) ([#121](https://github.com/harlan-zw/nuxt-seo-utils/pull/121))

### 🏡 Chore

- Bump deps ([476282f](https://github.com/harlan-zw/nuxt-seo-utils/commit/476282f))
- Bump deps ([0a3a486](https://github.com/harlan-zw/nuxt-seo-utils/commit/0a3a486))

### 🤖 CI

- Bump pnpm/action-setup to v6 (Node 24 runtime) ([95b3ee1](https://github.com/harlan-zw/nuxt-seo-utils/commit/95b3ee1))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.2.1...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.2.1...main)

### 🚀 Enhancements

- **devtools:** Ship devtools as a layer ([#117](https://github.com/harlan-zw/nuxt-seo-utils/pull/117))

### 🩹 Fixes

- **test:** Add vue as explicit devDependency ([8605bb8](https://github.com/harlan-zw/nuxt-seo-utils/commit/8605bb8))
- **test:** Pin vue to 3.5.35 in compat-v2 fixture ([d306266](https://github.com/harlan-zw/nuxt-seo-utils/commit/d306266))

### 🏡 Chore

- Bump ([66a4da3](https://github.com/harlan-zw/nuxt-seo-utils/commit/66a4da3))
- Bump ([70f2256](https://github.com/harlan-zw/nuxt-seo-utils/commit/70f2256))
- Bump ([e621612](https://github.com/harlan-zw/nuxt-seo-utils/commit/e621612))
- Bump ([70b39d3](https://github.com/harlan-zw/nuxt-seo-utils/commit/70b39d3))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.1.9...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.1.9...main)

### 🩹 Fixes

- Resolve @unhead/bundler + align vite plugin with nuxt 4.5 ([#109](https://github.com/harlan-zw/nuxt-seo-utils/pull/109))

### 🏡 Chore

- Bump ([102ea2f](https://github.com/harlan-zw/nuxt-seo-utils/commit/102ea2f))
- Bump ([3c11ff8](https://github.com/harlan-zw/nuxt-seo-utils/commit/3c11ff8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.1.6...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.1.6...main)

### 🩹 Fixes

- Use `'low'` alias for default tagPriority ([#104](https://github.com/harlan-zw/nuxt-seo-utils/pull/104))
- Move devtools-only deps to devDependencies ([e7d546e](https://github.com/harlan-zw/nuxt-seo-utils/commit/e7d546e))

### 🏡 Chore

- Bump ([c1a3f91](https://github.com/harlan-zw/nuxt-seo-utils/commit/c1a3f91))
- Bump ([059c6d8](https://github.com/harlan-zw/nuxt-seo-utils/commit/059c6d8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.1.4...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.1.4...main)

### 🩹 Fixes

- Set og:locale at low priority so i18n can override ([#102](https://github.com/harlan-zw/nuxt-seo-utils/pull/102))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.1.2...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.1.2...main)

### 🩹 Fixes

- Meta tag file detection only matches root public dir, support layers ([#101](https://github.com/harlan-zw/nuxt-seo-utils/pull/101))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.1.0...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.1.0...main)

### 🩹 Fixes

- False positive on missing i18n ([4abac6d](https://github.com/harlan-zw/nuxt-seo-utils/commit/4abac6d))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.5...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.5...main)

### 🚀 Enhancements

- **devtools:** Identity tab ([31ed322](https://github.com/harlan-zw/nuxt-seo-utils/commit/31ed322))

### 🏡 Chore

- Bump deps ([398bdd9](https://github.com/harlan-zw/nuxt-seo-utils/commit/398bdd9))
- Ignore exampls ([ac7e9d7](https://github.com/harlan-zw/nuxt-seo-utils/commit/ac7e9d7))
- Bump deps ([03013c6](https://github.com/harlan-zw/nuxt-seo-utils/commit/03013c6))
- Ignore devtools ([c8adad5](https://github.com/harlan-zw/nuxt-seo-utils/commit/c8adad5))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.4...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.4...main)

### 🏡 Chore

- Bump deps ([4ee4ed9](https://github.com/harlan-zw/nuxt-seo-utils/commit/4ee4ed9))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.3...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.3...main)

### 🩹 Fixes

- **devtools:** Conform ([f42534d](https://github.com/harlan-zw/nuxt-seo-utils/commit/f42534d))

### 🏡 Chore

- Bump deps ([ae4e382](https://github.com/harlan-zw/nuxt-seo-utils/commit/ae4e382))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.2...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.2...main)

### 🏡 Chore

- Bump deps ([c4bac7c](https://github.com/harlan-zw/nuxt-seo-utils/commit/c4bac7c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.1...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.1...main)

### 🩹 Fixes

- Normalize `twitter:image:src` paths ([b606e8b](https://github.com/harlan-zw/nuxt-seo-utils/commit/b606e8b))
- Normalize paths in client for dev mode ([3dc9c96](https://github.com/harlan-zw/nuxt-seo-utils/commit/3dc9c96))

### 🏡 Chore

- Sync ([4eaa335](https://github.com/harlan-zw/nuxt-seo-utils/commit/4eaa335))
- Examples ([8aaeae1](https://github.com/harlan-zw/nuxt-seo-utils/commit/8aaeae1))
- Label devtools ([2da3df5](https://github.com/harlan-zw/nuxt-seo-utils/commit/2da3df5))
- Bump deps ([f6c9b76](https://github.com/harlan-zw/nuxt-seo-utils/commit/f6c9b76))
- Bump deps ([8d3d1fc](https://github.com/harlan-zw/nuxt-seo-utils/commit/8d3d1fc))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v8.0.0...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v8.0.0...main)

### 🔥 Performance

- Optimize bundle ([a9a6f63](https://github.com/harlan-zw/nuxt-seo-utils/commit/a9a6f63))

### 🏡 Chore

- Sync ([0c89d91](https://github.com/harlan-zw/nuxt-seo-utils/commit/0c89d91))
- Sync ([3cb049c](https://github.com/harlan-zw/nuxt-seo-utils/commit/3cb049c))
- Sync ([0156094](https://github.com/harlan-zw/nuxt-seo-utils/commit/0156094))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.19...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.19...main)

### 🚀 Enhancements

- Nuxt-seo-utils CLI with icons command ([#76](https://github.com/harlan-zw/nuxt-seo-utils/pull/76))
- **seo:** Add configurable tagPriority for OG meta tags ([#89](https://github.com/harlan-zw/nuxt-seo-utils/pull/89))
- **seo:** Add useShareLinks composable for social sharing URLs ([#92](https://github.com/harlan-zw/nuxt-seo-utils/pull/92))
- **seo:** Extract fallback title logic into useFallbackTitle composable ([#91](https://github.com/harlan-zw/nuxt-seo-utils/pull/91))
- Devtools ([494bce5](https://github.com/harlan-zw/nuxt-seo-utils/commit/494bce5))
- Minify inline SSR scripts using esbuild/terser ([4e939b6](https://github.com/harlan-zw/nuxt-seo-utils/commit/4e939b6))
- Support two minification modes (esbuild + lightweight) ([d35cd0d](https://github.com/harlan-zw/nuxt-seo-utils/commit/d35cd0d))
- Support Rolldown (Vite 8) for build-time JS minification ([c568225](https://github.com/harlan-zw/nuxt-seo-utils/commit/c568225))
- Minify inline scripts and styles in SSR ([#99](https://github.com/harlan-zw/nuxt-seo-utils/pull/99))

### 🩹 Fixes

- **docs:** Update link to `infer-seo-meta-tags` plugin ([#80](https://github.com/harlan-zw/nuxt-seo-utils/pull/80))
- Ensure useServerSeoMeta takes precedence over site defaults ([5fcd4df](https://github.com/harlan-zw/nuxt-seo-utils/commit/5fcd4df))
- **breadcrumbs:** Resolve schema.org duplicate @id and double registration ([#88](https://github.com/harlan-zw/nuxt-seo-utils/pull/88))
- Narrow statusCode type before includes check ([23116ce](https://github.com/harlan-zw/nuxt-seo-utils/commit/23116ce))
- **i18n:** Resolve fallback page titles from i18n translations ([#94](https://github.com/harlan-zw/nuxt-seo-utils/pull/94))
- Preserve user-defined titles on error pages ([#90](https://github.com/harlan-zw/nuxt-seo-utils/pull/90))
- Merge main, fix CodeQL HTML regex warnings ([387ea7a](https://github.com/harlan-zw/nuxt-seo-utils/commit/387ea7a))
- Resolve typecheck errors in minifyPrerenderScripts ([71a013e](https://github.com/harlan-zw/nuxt-seo-utils/commit/71a013e))
- Suppress rolldown/experimental type error for Vite 7 projects ([0149984](https://github.com/harlan-zw/nuxt-seo-utils/commit/0149984))
- Use dynamic string import for rolldown to avoid TS2307 ([5f5caea](https://github.com/harlan-zw/nuxt-seo-utils/commit/5f5caea))
- Add eslint-disable for template-curly-in-string in minify tests ([dc9be4c](https://github.com/harlan-zw/nuxt-seo-utils/commit/dc9be4c))
- Use rolldown >=1.0.0-beta.0 peer dep to include pre-releases ([ebcb160](https://github.com/harlan-zw/nuxt-seo-utils/commit/ebcb160))
- Resolve CI lint, typecheck errors ([47fb321](https://github.com/harlan-zw/nuxt-seo-utils/commit/47fb321))

### 💅 Refactors

- Replace `fast-glob` with `tinyglobby` ([#82](https://github.com/harlan-zw/nuxt-seo-utils/pull/82))
- Improve useShareLinks API ([a7ec249](https://github.com/harlan-zw/nuxt-seo-utils/commit/a7ec249))
- Use pure JS minifier instead of esbuild dependency ([de64177](https://github.com/harlan-zw/nuxt-seo-utils/commit/de64177))
- Rename modes to build/runtime, minify static head scripts ([5717b93](https://github.com/harlan-zw/nuxt-seo-utils/commit/5717b93))
- Migrate devtools to nuxtseo-shared and nuxtseo-layer-devtools ([#98](https://github.com/harlan-zw/nuxt-seo-utils/pull/98))
- Independent build/runtime toggles, Unhead ssr:render plugin ([df6183e](https://github.com/harlan-zw/nuxt-seo-utils/commit/df6183e))
- Generalize to minify config covering both JS and CSS ([17cfb96](https://github.com/harlan-zw/nuxt-seo-utils/commit/17cfb96))

### 📖 Documentation

- Fix broken links, add descriptions, and add meta tag checker links ([#77](https://github.com/harlan-zw/nuxt-seo-utils/pull/77))
- Apply content audit fixes ([#78](https://github.com/harlan-zw/nuxt-seo-utils/pull/78))
- Fix internal links to use correct paths ([#79](https://github.com/harlan-zw/nuxt-seo-utils/pull/79))
- Update documentation links ([#81](https://github.com/harlan-zw/nuxt-seo-utils/pull/81))
- Add skilld agent skill snippet ([#83](https://github.com/harlan-zw/nuxt-seo-utils/pull/83))
- Add skilld snippet to installation docs ([#84](https://github.com/harlan-zw/nuxt-seo-utils/pull/84))
- Add minification guide, update README and introduction ([20e3c68](https://github.com/harlan-zw/nuxt-seo-utils/commit/20e3c68))
- Use code-group for config examples, add comprehensive tests ([b43c0f8](https://github.com/harlan-zw/nuxt-seo-utils/commit/b43c0f8))

### 🏡 Chore

- Bump deps ([981116c](https://github.com/harlan-zw/nuxt-seo-utils/commit/981116c))
- Bump deps ([601efd5](https://github.com/harlan-zw/nuxt-seo-utils/commit/601efd5))
- Lint ([c083773](https://github.com/harlan-zw/nuxt-seo-utils/commit/c083773))
- Lint ([9b7f471](https://github.com/harlan-zw/nuxt-seo-utils/commit/9b7f471))
- Lint ([32dd1bb](https://github.com/harlan-zw/nuxt-seo-utils/commit/32dd1bb))
- Sync ([24bff8a](https://github.com/harlan-zw/nuxt-seo-utils/commit/24bff8a))
- Sync ([26a8cdf](https://github.com/harlan-zw/nuxt-seo-utils/commit/26a8cdf))

### ✅ Tests

- Add seo.meta config key verification for #73 ([#93](https://github.com/harlan-zw/nuxt-seo-utils/pull/93), [#73](https://github.com/harlan-zw/nuxt-seo-utils/issues/73))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- 山吹色御守 ([@KazariEX](https://github.com/KazariEX))
- Nestor Vera ([@hacknug](https://github.com/hacknug))

## v7.0.18...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.18...main)

### 📖 Documentation

- Fix Nuxt badge icon ([#74](https://github.com/harlan-zw/nuxt-seo-utils/pull/74))
- Apply user feedback improvements ([#72](https://github.com/harlan-zw/nuxt-seo-utils/pull/72))

### 🏡 Chore

- Bump deps ([311fc22](https://github.com/harlan-zw/nuxt-seo-utils/commit/311fc22))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- IO-Fire ([@IO-Fire](https://github.com/IO-Fire))

## v7.0.17...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.17...main)

### 🩹 Fixes

- Normalize incorrect BCP 47 locales ([e5a286e](https://github.com/harlan-zw/nuxt-seo-utils/commit/e5a286e))

### 🏡 Chore

- Bump deps ([53df8cb](https://github.com/harlan-zw/nuxt-seo-utils/commit/53df8cb))
- Ts issue ([04b62d3](https://github.com/harlan-zw/nuxt-seo-utils/commit/04b62d3))
- Ts issue ([90d2cb7](https://github.com/harlan-zw/nuxt-seo-utils/commit/90d2cb7))
- Ts issue ([bab291e](https://github.com/harlan-zw/nuxt-seo-utils/commit/bab291e))
- Tests ([1925a8b](https://github.com/harlan-zw/nuxt-seo-utils/commit/1925a8b))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.16...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.16...main)

### 🩹 Fixes

- Broken vite plugin ordering ([a4dce75](https://github.com/harlan-zw/nuxt-seo-utils/commit/a4dce75))

### 🏡 Chore

- Bump ([3f55fe5](https://github.com/harlan-zw/nuxt-seo-utils/commit/3f55fe5))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.15...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.15...main)

### 🩹 Fixes

- Broken `dist` publishing ([bfc4d16](https://github.com/harlan-zw/nuxt-seo-utils/commit/bfc4d16))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.14...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.14...main)

### 🩹 Fixes

- NPM Trusted Publishing ([6e2257b](https://github.com/harlan-zw/nuxt-seo-utils/commit/6e2257b))
- Explicit `moduleDependencies` ([06f027c](https://github.com/harlan-zw/nuxt-seo-utils/commit/06f027c))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.13...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.13...main)

### 🩹 Fixes

- **useBreadcrumbItems:** Ensure overrides take precedence over route.meta.breadcrumb ([#69](https://github.com/harlan-zw/nuxt-seo-utils/pull/69))

### 🏡 Chore

- Bump deps ([e5298f9](https://github.com/harlan-zw/nuxt-seo-utils/commit/e5298f9))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Vincent De Vreede <vincentdevreede@live.nl>

## v7.0.12...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.12...main)

### 🩹 Fixes

- Get latest match for nested routes ([29bcc9d](https://github.com/harlan-zw/nuxt-seo-utils/commit/29bcc9d))

### 🏡 Chore

- Bump nuxt v4 ([db7ae13](https://github.com/harlan-zw/nuxt-seo-utils/commit/db7ae13))
- Type issues ([8dda6c8](https://github.com/harlan-zw/nuxt-seo-utils/commit/8dda6c8))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Maarten Van Hunsel ([@maartenvanhunsel](https://github.com/maartenvanhunsel))

## v7.0.11...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.11...main)

### 🩹 Fixes

- **useBreadcrumbItems:** Switch `watch` to sync mode ([#63](https://github.com/harlan-zw/nuxt-seo-utils/pull/63))
- Honour site config `defaultLocale`, fallback to `en` ([86f0296](https://github.com/harlan-zw/nuxt-seo-utils/commit/86f0296))

### 🏡 Chore

- Bump deps ([04d337a](https://github.com/harlan-zw/nuxt-seo-utils/commit/04d337a))
- Broken breadcrumb tests ([3444ec5](https://github.com/harlan-zw/nuxt-seo-utils/commit/3444ec5))
- Broken runtime tests ([6edda46](https://github.com/harlan-zw/nuxt-seo-utils/commit/6edda46))
- Extra tests ([cfaac90](https://github.com/harlan-zw/nuxt-seo-utils/commit/cfaac90))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Zumm <jan.plys@gmail.com>

## v7.0.10...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.10...main)

### 🚀 Enhancements

- Add option to hide breadcrumbs with non-existing path ([#61](https://github.com/harlan-zw/nuxt-seo-utils/pull/61))

### 🩹 Fixes

- **App Icons:** Support multiple apple touch icons ([dc044f4](https://github.com/harlan-zw/nuxt-seo-utils/commit/dc044f4))

### 🏡 Chore

- Bump deps ([81a62e7](https://github.com/harlan-zw/nuxt-seo-utils/commit/81a62e7))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))
- Zumm <jan.plys@gmail.com>

## v7.0.9...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.9...main)

### 🩹 Fixes

- **useBreadcrumbItems:** Hydration mismatch ([00646d5](https://github.com/harlan-zw/nuxt-seo-utils/commit/00646d5))

### 🏡 Chore

- Bump deps ([62b0e26](https://github.com/harlan-zw/nuxt-seo-utils/commit/62b0e26))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.8...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.8...main)

### 🩹 Fixes

- Reactive `<html lang>` attribute ([08ad4d6](https://github.com/harlan-zw/nuxt-seo-utils/commit/08ad4d6))

### 🏡 Chore

- Bump dep ([acf3bce](https://github.com/harlan-zw/nuxt-seo-utils/commit/acf3bce))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

## v7.0.7...main

[compare changes](https://github.com/harlan-zw/nuxt-seo-utils/compare/v7.0.7...main)

### 🩹 Fixes

- **useBreadcrumbItems:** Broken display when conditionally rendered ([78e7220](https://github.com/harlan-zw/nuxt-seo-utils/commit/78e7220))
- **redirectToCanonicalSiteUrl:** Disable for prerendering and non-production environments ([132d72e](https://github.com/harlan-zw/nuxt-seo-utils/commit/132d72e))

### 🏡 Chore

- Bump & lint ([b16b2ad](https://github.com/harlan-zw/nuxt-seo-utils/commit/b16b2ad))
- Maybe fix ts errors ([1f43d6b](https://github.com/harlan-zw/nuxt-seo-utils/commit/1f43d6b))
- Lint ([f425952](https://github.com/harlan-zw/nuxt-seo-utils/commit/f425952))

### ❤️ Contributors

- Harlan Wilton ([@harlan-zw](https://github.com/harlan-zw))

