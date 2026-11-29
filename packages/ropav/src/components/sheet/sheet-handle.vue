<script setup lang="ts" vapor>
import type { SheetHandleProps } from "./sheet.types";

import { computed } from "vue";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetHandleProps>();

defineSlots<{ default?: () => unknown }>();

const { slots } = useSheetContext();

const styles = computed(() => slots.value.handle({ class: props.class }));

/**
 * Hidden from assistive technology: it is a grab affordance for a pointer, with nothing to
 * announce, and it cannot be driven from the keyboard — the close controls are the accessible way
 * out. Renders a bar unless given a grip of its own.
 */
</script>

<template>
  <div aria-hidden="true" :class="styles" data-slot="sheet-handle">
    <slot>
      <span :class="slots.handleBar()" data-slot="sheet-handle-bar" />
    </slot>
  </div>
</template>
