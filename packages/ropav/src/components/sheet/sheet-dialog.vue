<script setup lang="ts" vapor>
import type { SheetDialogProps } from "./sheet.types";
import type { CSSProperties } from "vue";

import { computed, shallowRef, watch } from "vue";

import { provideFieldIdsContext, useFieldIds } from "../../composables/use-field-ids";
import { provideSurfaceContext } from "../surface";

import { nextFrame, scrollAlongAxis, timelineName } from "./sheet-stage";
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

/**
 * A control focused in the part of the sheet that is off screen — one resting at a snap point, with
 * the rest of it below the edge — draws the sheet out to its full size, so focus never lands where
 * nobody can see it. Fully revealed is where the stage, a viewport in size, lies on the viewport, so
 * the distance is read off the stage and holds for every edge and for the clamped geometry alike.
 */
const onFocusin = (event: FocusEvent) => {
  const dialog = element.value;
  const target = event.target;

  if (!overlay || !dialog || !(target instanceof Element) || target === dialog) return;
  if (overlay.isEntering.value || overlay.isExiting.value || overlay.isExpanded.value) return;

  const scroller = dialog.closest<HTMLElement>("[data-sheet-scroll]");
  const stage = dialog.closest<HTMLElement>('[data-slot="sheet-stage"]');

  if (!scroller || !stage || scroller.hasAttribute("data-handle-dragging")) return;

  const { axis } = overlay.swipe.value;
  const box = target.getBoundingClientRect();
  const isOffScreen =
    axis === "y" ? box.top < 0 || box.bottom > innerHeight : box.left < 0 || box.right > innerWidth;

  if (!isOffScreen) return;

  // On the next frame: WebKit reveals the focused element after the event, which cuts short a
  // smooth scroll started inside it.
  void nextFrame().then(() => {
    if (!scroller.isConnected || overlay.isExpanded.value) return;

    // A control far down the body is brought into it too. The body only scrolls once the sheet is
    // drawn out, and Chromium scrolls it on focus anyway while WebKit leaves it where it was.
    const body = target.closest<HTMLElement>('[data-slot="sheet-body"]');

    if (body && dialog.contains(body)) {
      const bodyBox = body.getBoundingClientRect();
      const targetBox = target.getBoundingClientRect();

      if (targetBox.bottom > bodyBox.bottom) body.scrollTop += targetBox.bottom - bodyBox.bottom;
      else if (targetBox.top < bodyBox.top) body.scrollTop -= bodyBox.top - targetBox.top;
    }

    const stageBox = stage.getBoundingClientRect();
    const current = axis === "y" ? scroller.scrollTop : scroller.scrollLeft;

    scrollAlongAxis(scroller, axis, current + (axis === "y" ? stageBox.top : stageBox.left), true);
  });
};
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
    @focusin="onFocusin"
  >
    <slot :close="state.close" />
  </section>
</template>
