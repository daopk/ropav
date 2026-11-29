<script setup lang="ts" vapor>
import type { SliderStepsProps } from "./slider.types";

import { computed } from "vue";

import { dataAttr } from "../../utils/assertion";
import { composeSlotClassName } from "../../utils/compose";

import { getSliderFilledRange, getSliderIndicatorStyle } from "./slider-indicator";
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
const minimum = computed(() => state.getThumbMinValue(0));

/**
 * The last thumb's ceiling is the slider's maximum. Reading it touches the thumbs, so it is a
 * computed of its own: a number that stays the same as they move, so nothing built on it re-runs.
 */
const maximum = computed(() => state.getThumbMaxValue(state.values.value.length - 1));

const values = computed(() => {
  const min = minimum.value;
  const max = maximum.value;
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

/**
 * Each dot's place, built once for the bounds and the step and kept as the thumbs move: dragging
 * changes only which dots are filled, and up to a thousand of them need no new style each frame.
 */
const dots = computed(() =>
  values.value.map((value) => ({
    style: getSliderIndicatorStyle(
      state,
      value,
      slider.direction.value,
      minimum.value === maximum.value,
    ),
    value,
  })),
);

const filled = computed(() => getSliderFilledRange(state));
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
      v-for="(dot, index) in dots"
      :key="index"
      :class="slots.step()"
      :data-disabled="dataAttr(state.isDisabled.value)"
      :data-filled="dataAttr(dot.value >= filled[0] && dot.value <= filled[1])"
      data-slot="slider-step"
      :data-value="dot.value"
      :style="dot.style"
    />
  </div>
</template>
