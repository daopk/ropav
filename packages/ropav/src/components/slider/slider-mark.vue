<script setup lang="ts" vapor>
import type { SliderMarkProps } from "./slider.types";

import { computed } from "vue";

import { composeSlotClassName } from "../../utils/compose";

import { getSliderIndicatorProps } from "./slider-indicator";
import { useSliderContext } from "./slider.context";

const props = defineProps<SliderMarkProps>();

defineSlots<{ default?: () => unknown }>();

const { slider, slots, state } = useSliderContext();

/** A mark off the end of the range has nowhere on the track to stand, so it is not drawn. */
const isShown = computed(
  () =>
    Number.isFinite(props.value) &&
    props.value >= state.getThumbMinValue(0) &&
    props.value <= state.getThumbMaxValue(state.values.value.length - 1),
);

const indicator = computed(() =>
  getSliderIndicatorProps(state, props.value, slider.direction.value),
);
</script>

<template>
  <div
    v-if="isShown"
    :class="composeSlotClassName(slots.mark, props.class)"
    data-slot="slider-mark"
    v-bind="indicator"
  >
    <slot>{{ state.getFormattedValue(props.value) }}</slot>
  </div>
</template>
