<script setup lang="ts" vapor>
import type { SliderStepsProps } from "./slider.types";

import { computed } from "vue";

import { dataAttr } from "../../utils/assertion";
import { composeSlotClassName } from "../../utils/compose";

import { getSliderIndicatorProps } from "./slider-indicator";
import { useSliderContext } from "./slider.context";

const props = defineProps<SliderStepsProps>();

const { slider, slots, state } = useSliderContext();

/** How many decimal places a number carries, its exponent included, so `1e-7` counts as seven. */
const decimalPlaces = (value: number) => {
  const [coefficient = "", exponent = "0"] = value.toString().split("e");

  return Math.max(0, (coefficient.split(".")[1]?.length ?? 0) - Number(exponent));
};

/**
 * The value at every step, from the minimum to the maximum.
 *
 * None at all for a range that cannot be stepped through, or for one that would draw more than a
 * thousand dots — a step that fine is not something a dot per step can show, and the markup would
 * have no bound. Each value is rounded to the precision of the minimum and the step, so `0.1 * 3`
 * does not drift to `0.30000000000000004`, and the count allows for that drift too, so `0.3 / 0.1`
 * does not lose the dot at the end.
 */
const values = computed(() => {
  const thumbs = state.values.value;
  const min = state.getThumbMinValue(0);
  const max = state.getThumbMaxValue(thumbs.length - 1);
  const step = state.step.value;
  const span = (max - min) / step;
  const count = Math.floor(span + Number.EPSILON * Math.max(1, span) * 4) + 1;

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    max < min ||
    !Number.isFinite(step) ||
    step <= 0 ||
    !Number.isFinite(count) ||
    count <= 0 ||
    count > 1000
  ) {
    return [];
  }

  const precision = Math.max(decimalPlaces(min), decimalPlaces(step));

  return Array.from({ length: count }, (_, index) => {
    const raw = min + index * step;

    return Math.min(max, precision <= 100 ? Number(raw.toFixed(precision)) : raw);
  });
});
</script>

<template>
  <div
    v-if="values.length > 0"
    aria-hidden="true"
    :class="composeSlotClassName(slots.steps, props.class)"
    :data-direction="slider.direction.value"
    :data-disabled="dataAttr(state.isDisabled.value)"
    :data-orientation="state.orientation.value"
    data-slot="slider-steps"
  >
    <span
      v-for="(value, index) in values"
      :key="index"
      :class="slots.step()"
      data-slot="slider-step"
      v-bind="getSliderIndicatorProps(state, value, slider.direction.value)"
    />
  </div>
</template>
