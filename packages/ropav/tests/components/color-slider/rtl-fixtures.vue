<script setup lang="ts" vapor>
import type { ColorSliderProps } from "@/components/color-slider";

import { I18nProvider } from "@/components/i18n-provider";

import Fixture from "./fixtures.vue";

// The colour slider under a right-to-left locale, set through the provider alone.
defineProps<ColorSliderProps>();
</script>

<template>
  <I18nProvider locale="ar-EG">
    <Fixture :channel="$props.channel" :default-value="$props.defaultValue" />
  </I18nProvider>
</template>
