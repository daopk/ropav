<script setup lang="ts" vapor>
import type { SheetBodyProps } from "./sheet.types";

import { computed } from "vue";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetBodyProps>();

defineSlots<{ default?: () => unknown }>();

const { slots } = useSheetContext();

const styles = computed(() => slots.value.body({ class: props.class }));
</script>

<template>
  <div :class="styles" data-slot="sheet-body">
    <slot />
  </div>
</template>
