<script setup lang="ts">
import { useHead } from '#imports'

useHead({
  htmlAttrs: { lang: 'fr' },
}, { tagPriority: 'high' })
</script>

<template>
  <div>
    <h1>lang override with priority</h1>
  </div>
</template>
