<script setup lang="ts">
import { useHead } from '#imports'

useHead({
  htmlAttrs: { lang: 'fr' },
}, { tagPriority: 'low' })
</script>

<template>
  <div>
    <h1>lang override with low priority</h1>
  </div>
</template>
