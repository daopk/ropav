<script setup lang="ts" vapor>
import type { SheetBackdropProps } from "./sheet.types";

import { sheetVariants } from "@ropav/styles";
import { computed, shallowRef } from "vue";

import { provideFocusResponder } from "../../composables/focus-responder";
import { providePressResponder } from "../../composables/press-responder";
import { useModalOverlay } from "../../composables/use-modal-overlay";
import { useModalTransition } from "../../composables/use-modal-transition";
import { usePortal } from "../../composables/use-portal";
import { dataAttr } from "../../utils/assertion";

import { provideSheetContext, provideSheetOverlayContext, useSheetContext } from "./sheet.context";

// The three-state booleans declare an explicit `undefined` default so an absent prop stays absent
// rather than reading as a deliberate `false`.
const props = withDefaults(defineProps<SheetBackdropProps>(), {
  isEntering: undefined,
  isExiting: undefined,
});

defineSlots<{ default?: () => unknown }>();

const context = useSheetContext();
const { isDismissable, state } = context;

const dimElement = shallowRef<HTMLElement | null>(null);
const contentElement = shallowRef<HTMLElement | null>(null);

const isOpen = () => state.isOpen.value;

/**
 * Held in the document through the exit, which is otherwise a contradiction: the sheet has to be
 * gone and still be there to slide away. The dimming layer's fade and the panel's slide are the two
 * halves, and the overlay stays until both have finished.
 */
const transition = useModalTransition({
  backdropRef: dimElement,
  contentRef: contentElement,
  isEntering: () => props.isEntering,
  isExiting: () => props.isExiting,
  isOpen,
});

/**
 * The machinery is owned here but acts on the **panel**: a press on the page beside it is outside
 * the sheet and dismisses it. A sheet that cannot be dismissed ignores Escape as well, so the
 * only ways out are the ones inside it.
 */
const overlay = useModalOverlay({
  isDismissable: () => isDismissable.value,
  isKeyboardDismissDisabled: () => !isDismissable.value,
  isOpen,
  modalRef: contentElement,
  onClose: state.close,
  shouldCloseOnInteractOutside: props.shouldCloseOnInteractOutside,
});

/**
 * Nothing inside the sheet is the trigger. Everything it renders is slot content of this component,
 * so the boundary is here: without it every `Button` in the body would also toggle the sheet.
 */
providePressResponder(null);
provideFocusResponder(null);

const slots = computed(() => ({
  ...context.slots.value,
  ...sheetVariants({ placement: context.placement.value, variant: props.variant }),
}));

provideSheetContext({ ...context, slots });

provideSheetOverlayContext({
  close: state.close,
  isContentEntering: transition.isContentEntering,
  isExiting: transition.isExiting,
  onKeydown: overlay.onKeydown,
  registerContentElement: (element) => {
    contentElement.value = element;
  },
});

// The component's own container wins over the nearest `PortalProvider`'s, which wins over the body.
const portal = usePortal();
const target = computed(() => props.portalContainer ?? portal.container.value);

const setDimElement = (next: unknown) => {
  dimElement.value = (next as HTMLElement | null) ?? null;
};
</script>

<template>
  <Teleport v-if="transition.isPresent.value" :to="target">
    <div
      :class="slots.overlay({ class: props.class })"
      :data-entering="dataAttr(transition.isBackdropEntering.value)"
      :data-exiting="dataAttr(transition.isExiting.value)"
      :data-placement="context.placement.value"
      data-slot="sheet-overlay"
      :style="[props.style, overlay.viewportStyle.value]"
    >
      <div
        :ref="setDimElement"
        :class="slots.backdrop()"
        :data-entering="dataAttr(transition.isBackdropEntering.value)"
        :data-exiting="dataAttr(transition.isExiting.value)"
        data-slot="sheet-backdrop"
      />
      <slot />
    </div>
  </Teleport>
</template>
