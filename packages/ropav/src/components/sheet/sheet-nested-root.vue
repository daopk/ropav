<script setup lang="ts" vapor>
import type { SheetRootProps } from "./sheet.types";

import SheetRoot from "./sheet-root.vue";
import { useSheetContext } from "./sheet.context";

// The same explicit `undefined` defaults as the root, so an absent prop reaches it absent rather
// than as a `false` Vue cast on the way through.
const props = withDefaults(defineProps<SheetRootProps>(), {
  defaultOpen: undefined,
  isDetached: false,
  isDisabled: undefined,
  isDismissable: true,
  isOpen: undefined,
  placement: "bottom",
});

const emit = defineEmits<{
  openChange: [isOpen: boolean];
  "update:isOpen": [isOpen: boolean];
}>();

defineSlots<{ default?: () => unknown }>();

/**
 * A sheet opened from inside another. Any sheet opened while one is open joins the stack — the
 * one below steps back and only the bottom one dims the page — so what this adds is the promise:
 * it says where it belongs, and refuses to render anywhere else, where a plain root would quietly
 * open a sheet on its own.
 */
const onOpenChange = (isOpen: boolean) => emit("openChange", isOpen);
const onUpdateIsOpen = (isOpen: boolean) => emit("update:isOpen", isOpen);

try {
  useSheetContext();
} catch {
  throw new Error("`SheetNestedRoot` must be placed inside another sheet.");
}
</script>

<template>
  <SheetRoot
    :default-open="props.defaultOpen"
    :is-detached="props.isDetached"
    :is-disabled="props.isDisabled"
    :is-dismissable="props.isDismissable"
    :is-open="props.isOpen"
    :placement="props.placement"
    :snap-points="props.snapPoints"
    :state="props.state"
    @open-change="onOpenChange"
    @update:is-open="onUpdateIsOpen"
  >
    <slot />
  </SheetRoot>
</template>
