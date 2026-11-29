<script setup lang="ts" vapor>
import type { SheetDialogProps } from "./sheet.types";

import { computed, shallowRef, watch } from "vue";

import { provideFieldIdsContext, useFieldIds } from "../../composables/use-field-ids";
import { provideSurfaceContext } from "../surface";

import { useSheetContext } from "./sheet.context";

const props = withDefaults(defineProps<SheetDialogProps>(), { role: "dialog" });

defineSlots<{ default?: (props: { close: () => void }) => unknown }>();

const { dialogId, labelledBy, placement, slots, state } = useSheetContext();

const element = shallowRef<HTMLElement | null>(null);

// The panel is a surface in its own right, so anything inside it that picks its colours from the
// surface it sits on — a field, a chip — reads the panel rather than the page behind it.
provideSurfaceContext({ variant: computed(() => "default" as const) });

// Only the heading is referenced, so nothing else hands out an id it would never be pointed at.
const { context, headingId } = useFieldIds({ slots: ["heading"] });

provideFieldIdsContext(context);

/**
 * The heading names the dialog, and the trigger names it when there is no heading — a dialog with
 * no accessible name at all is the one outcome worth avoiding.
 */
const labelledByResolved = computed(() => headingId.value ?? labelledBy.value);

const styles = computed(() => slots.value.dialog({ class: props.class }));

const setElement = (next: unknown) => {
  element.value = (next as HTMLElement | null) ?? null;
};

/**
 * Focus the dialog once it appears, unless something inside already has focus. Without this a
 * keyboard user is left on the trigger with the sheet open in front of them.
 */
watch(
  element,
  (dialog) => {
    if (!dialog) return;
    if (dialog.contains(document.activeElement)) return;

    dialog.focus({ preventScroll: true });
  },
  { flush: "post", immediate: true },
);
</script>

<template>
  <section
    :id="dialogId"
    :ref="setElement"
    :aria-labelledby="labelledByResolved"
    :class="styles"
    :data-placement="placement"
    data-slot="sheet-dialog"
    :role="props.role"
    tabindex="-1"
  >
    <slot :close="state.close" />
  </section>
</template>
