<script setup lang="ts" vapor>
import type { SliderMarksProps } from "./slider.types";

import { dataAttr } from "../../utils/assertion";
import { composeSlotClassName } from "../../utils/compose";

import { useSliderContext } from "./slider.context";

const props = defineProps<SliderMarksProps>();

defineSlots<{ default?: () => unknown }>();

const { slider, slots, state } = useSliderContext();
</script>

<template>
  <div
    :class="composeSlotClassName(slots.marks, props.class)"
    :data-direction="slider.direction.value"
    :data-disabled="dataAttr(state.isDisabled.value)"
    :data-orientation="state.orientation.value"
    data-slot="slider-marks"
  >
    <slot />
  </div>
</template>
