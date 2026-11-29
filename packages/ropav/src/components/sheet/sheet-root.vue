<script setup lang="ts" vapor>
import type { SheetRootProps } from "./sheet.types";

import { sheetVariants } from "@ropav/styles";
import { computed } from "vue";

import { providePressResponder } from "../../composables/press-responder";
import { useDialogTrigger } from "../../composables/use-dialog-trigger";
import { useOverlayTriggerState } from "../../composables/use-overlay-trigger-state";

import { provideSheetContext } from "./sheet.context";

// `isOpen` declares an explicit `undefined` default, which is what distinguishes an uncontrolled
// sheet from one a caller is holding closed.
const props = withDefaults(defineProps<SheetRootProps>(), {
  isDetached: false,
  isDismissable: true,
  isOpen: undefined,
  placement: "bottom",
});

const emit = defineEmits<{
  openChange: [isOpen: boolean];
  "update:isOpen": [isOpen: boolean];
}>();

defineSlots<{ default?: () => unknown }>();

/** An externally held state wins over `isOpen`: the same thing said a different way. */
const state = useOverlayTriggerState({
  defaultOpen: props.defaultOpen,
  isOpen: () => (props.state ? props.state.isOpen.value : props.isOpen),
  onOpenChange: (isOpen) => {
    props.state?.setOpen(isOpen);
    emit("openChange", isOpen);
    emit("update:isOpen", isOpen);
  },
});

const trigger = useDialogTrigger({ isDisabled: () => props.isDisabled }, state);

// The trigger is whatever pressable sits inside — `<Sheet><Button/></Sheet>` — and `SheetTrigger`
// exists for a button that should carry the sheet's own trigger styling.
providePressResponder(trigger.responder);

/**
 * The placement lives on the root rather than on the panel, unlike a drawer's: the edge decides
 * the whole overlay — which way the panel slides, and in the next step which way it is swiped —
 * and the backdrop needs it as much as the panel does.
 */
const placement = computed(() => props.placement);

provideSheetContext({
  dialogId: trigger.overlayId,
  isDetached: computed(() => props.isDetached),
  isDismissable: computed(() => props.isDismissable),
  labelledBy: trigger.triggerId,
  placement,
  snapPoints: computed(() => props.snapPoints ?? []),
  slots: computed(() => sheetVariants({ placement: placement.value })),
  state,
});
</script>

<template>
  <slot />
</template>
