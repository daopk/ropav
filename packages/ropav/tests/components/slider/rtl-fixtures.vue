<script setup lang="ts" vapor>
import type { SliderProps } from "@/components/slider";

import { I18nProvider } from "@/components/i18n-provider";

import SliderFixture from "./fixtures.vue";

// The slider under a right-to-left locale, the way an app sets one: through the provider, with
// nothing on the DOM saying so.
defineProps<SliderProps & { withSteps?: boolean; marks?: number[] }>();
</script>

<template>
  <I18nProvider locale="ar-EG">
    <SliderFixture
      :default-value="$props.defaultValue"
      :marks="$props.marks"
      :max-value="$props.maxValue"
      :min-value="$props.minValue"
      :step="$props.step"
      :with-steps="$props.withSteps"
    />
  </I18nProvider>
</template>
