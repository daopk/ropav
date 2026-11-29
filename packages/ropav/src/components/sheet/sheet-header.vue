<script setup lang="ts" vapor>
import type { SheetHeaderProps } from "./sheet.types";

import { computed } from "vue";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetHeaderProps>();

defineSlots<{ default?: () => unknown }>();

const { slots } = useSheetContext();

const styles = computed(() => slots.value.header({ class: props.class }));
</script>

<template>
  <div :class="styles" data-slot="sheet-header">
    <slot />
  </div>
</template>
