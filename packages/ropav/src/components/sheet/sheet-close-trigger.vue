<script setup lang="ts" vapor>
import type { SheetCloseTriggerProps } from "./sheet.types";

import { computed } from "vue";

import { CloseButton } from "../close-button";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetCloseTriggerProps>();

const { slots, state } = useSheetContext();

const styles = computed(() => slots.value.closeTrigger({ class: props.class }));

// A component's `click` is an emit rather than a DOM listener, so it is not subject to the rule that
// keeps handlers off `v-bind`.
const onClick = () => state.close();

/**
 * `aria-label` is deliberately not declared as a prop: `CloseButton` already names itself, and a
 * declared prop bound as `undefined` would merge over that default and leave the button unnamed. A
 * caller's label still wins through fallthrough. It also closes a sheet that cannot be dismissed —
 * that only takes away the ways out that are not a control.
 */
</script>

<template>
  <CloseButton
    :class="styles"
    data-slot="sheet-close-trigger"
    :is-disabled="props.isDisabled"
    @click="onClick"
  />
</template>
