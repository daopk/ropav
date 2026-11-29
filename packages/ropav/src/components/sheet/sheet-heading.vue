<script setup lang="ts" vapor>
import type { SheetHeadingProps } from "./sheet.types";

import { computed } from "vue";

import { useFieldIdsContext } from "../../composables/use-field-ids";

import { useSheetContext } from "./sheet.context";

const props = defineProps<SheetHeadingProps>();

defineSlots<{ default?: () => unknown }>();

const { slots } = useSheetContext();

// The heading takes the id the dialog points `aria-labelledby` at, which is how a sheet is named by
// what it says rather than by the button that opened it.
const fieldIds = useFieldIdsContext();
const id = fieldIds?.claimHeadingId();

/**
 * Two by default: a dialog is a document of its own to assistive technology, so its heading starts
 * one level below the page title rather than continuing the page's outline.
 */
const tag = computed(() => `h${props.level ?? 2}`);

const styles = computed(() => slots.value.heading({ class: props.class }));
</script>

<template>
  <component :is="tag" :id="id" :class="styles" data-slot="sheet-heading">
    <slot />
  </component>
</template>
