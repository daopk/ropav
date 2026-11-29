<script setup lang="ts" vapor>
import type { SheetFooterProps } from "./sheet.types";

import { computed } from "vue";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetFooterProps>();

defineSlots<{ default?: () => unknown }>();

const { slots } = useSheetContext();

const styles = computed(() => slots.value.footer({ class: props.class }));
</script>

<template>
  <div :class="styles" data-slot="sheet-footer">
    <slot />
  </div>
</template>
