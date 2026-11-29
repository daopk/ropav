<script setup lang="ts" vapor>
import type { SheetDialogProps } from "./sheet.types";
import type { CSSProperties } from "vue";

import { computed, shallowRef, watch } from "vue";

import { provideFieldIdsContext, useFieldIds } from "../../composables/use-field-ids";
import { provideSurfaceContext } from "../surface";

import { timelineName } from "./sheet-stage";
import { useSheetContext, useSheetOverlayContext } from "./sheet.context";

const props = withDefaults(defineProps<SheetDialogProps>(), { role: "dialog" });

defineSlots<{ default?: (props: { close: () => void }) => unknown }>();

const { dialogId, labelledBy, placement, slots, state } = useSheetContext();
const overlay = useSheetOverlayContext();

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
 * The dialog is the subject of the view timeline every sheet animation runs on — the backdrop's
 * fade, and a sheet below stepping back. Not the panel, whose overscroll padding means it is never
 * entirely in view. The inset crops the two-viewport scroller down to the viewport that shows.
 */
const style = computed<CSSProperties>(() => {
  if (!overlay) return {};

  const { after, axis, before } = overlay.swipe.value;
  const length = axis === "y" ? "100dvh" : "100dvw";

  return {
    viewTimelineAxis: axis,
    viewTimelineInset: before && !after ? `${length} 0` : `0 ${length}`,
    viewTimelineName: timelineName(overlay.stackIndex.value),
  } as CSSProperties;
});

/**
 * Focus the dialog once the sheet has scrolled in, unless something inside already has focus.
 * Not before: on iOS, moving the VoiceOver cursor into the sheet scrolls, which would cut the
 * scroll in short. Without this a keyboard user is left on the trigger with the sheet open.
 */
watch(
  [element, () => overlay?.isEntering.value ?? false],
  ([dialog, isEntering]) => {
    if (!dialog || isEntering) return;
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
    data-sheet-content
    :data-placement="placement"
    data-slot="sheet-dialog"
    :role="props.role"
    :style="style"
    tabindex="-1"
  >
    <slot :close="state.close" />
  </section>
</template>
