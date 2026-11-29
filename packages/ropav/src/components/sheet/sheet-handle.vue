<script setup lang="ts" vapor>
import type { SheetHandleProps } from "./sheet.types";

import { computed } from "vue";

import { useSheetContext } from "./sheet.context";
import { useSheetHandleDrag } from "./use-sheet-handle-drag";

const props = defineProps<SheetHandleProps>();

defineSlots<{ default?: () => unknown }>();

const { isDismissable, placement, slots, snapPoints, state } = useSheetContext();

const styles = computed(() => slots.value.handle({ class: props.class }));

/**
 * A pointer dragging the handle moves the sheet, for a mouse that has no swipe to scroll it with;
 * a finger on the panel scrolls it natively. Bound one by one, so a re-render during the drag never
 * re-attaches them.
 */
const drag = useSheetHandleDrag({
  close: () => state.close(),
  hasSnapPoints: () => snapPoints.value.length > 0,
  isDismissable: () => isDismissable.value,
  isOpen: () => state.isOpen.value,
  placement: () => placement.value,
});

/**
 * Hidden from assistive technology: a grab affordance for a pointer, with nothing to announce, and
 * not driven from the keyboard — the close controls are the accessible way out. Renders a bar unless
 * given a grip of its own.
 */
</script>

<template>
  <div
    aria-hidden="true"
    :class="styles"
    data-slot="sheet-handle"
    @lostpointercapture="drag.onLostpointercapture"
    @pointercancel="drag.onPointercancel"
    @pointerdown="drag.onPointerdown"
    @pointermove="drag.onPointermove"
    @pointerup="drag.onPointerup"
  >
    <slot>
      <span :class="slots.handleBar()" data-slot="sheet-handle-bar" />
    </slot>
  </div>
</template>
