<script setup lang="ts" vapor>
import type { SheetContentProps } from "./sheet.types";
import type { CSSProperties } from "vue";

import { computed, shallowRef, watch } from "vue";

import { dataAttr } from "../../utils/assertion";
import { OverlayDismissButton } from "../overlay";

import { POSITION_ALIGNMENT, viewportPadding } from "./sheet-stage";
import { useSheetContext, useSheetOverlayContext } from "./sheet.context";

const props = defineProps<SheetContentProps>();

defineSlots<{ default?: () => unknown }>();

const { isDetached, isDismissable, placement, slots, state } = useSheetContext();
const overlay = useSheetOverlayContext();

const scroller = shallowRef<HTMLElement | null>(null);
const stage = shallowRef<HTMLElement | null>(null);
const element = shallowRef<HTMLElement | null>(null);

const swipe = computed(
  () =>
    overlay?.swipe.value ?? {
      after: true,
      axis: "y" as const,
      before: false,
      containerOffset: 0,
    },
);

const viewport = computed(() => (swipe.value.axis === "y" ? "100dvh" : "100dvw"));

const isTransitioning = computed(
  () =>
    !state.isOpen.value || Boolean(overlay?.isEntering.value) || Boolean(overlay?.isExiting.value),
);

/**
 * A sheet that cannot be dismissed cannot be swiped out either: while it rests, the stage is moved
 * so the scroll travel ends at the sheet, leaving a pixel so the scroller stays scrollable and the
 * browser still shows its own overscroll bounce. Opening and closing need the full travel back.
 */
const isClamped = computed(() => !isDismissable.value && !isTransitioning.value);

const CLAMPED_TRAVEL = "1px";

/** Where the stage sits in the scroll content: a viewport in, so it can scroll off the start. */
const stageStart = computed(() => {
  const { after, axis } = swipe.value;

  return isClamped.value && after
    ? CLAMPED_TRAVEL
    : `calc(${viewport.value} + ${viewportPadding(after, axis)})`;
});

const endMarker = computed(() => {
  const { before } = swipe.value;

  if (isClamped.value && before) return `calc(${CLAMPED_TRAVEL} + ${viewport.value})`;

  return `calc(${stageStart.value} + ${viewport.value})`;
});

/** A snap marker a whole viewport long, so its start or end edge lands on the position. */
const snapStyle = (point: string, align: string): CSSProperties => {
  const { axis } = swipe.value;
  const unit = axis === "y" ? "dvh" : "dvw";

  return {
    height: axis === "y" ? `100${unit}` : "1px",
    left: axis === "x" ? point : "0px",
    position: "absolute",
    scrollSnapAlign: align,
    top: axis === "y" ? point : "0px",
    width: axis === "x" ? `100${unit}` : "1px",
  };
};

const startSnap = computed(() =>
  snapStyle("0px", isClamped.value && swipe.value.after ? "none" : "start"),
);

const endSnap = computed(() =>
  snapStyle(endMarker.value, isClamped.value && swipe.value.before ? "none" : "end"),
);

/**
 * The scroller: two viewports along the swipe axis, one across it, placed where the page is
 * scrolled to. The geometry is physical, so it runs left to right whatever the page's direction.
 */
const scrollerStyle = computed<CSSProperties>(() => {
  const { axis, containerOffset } = swipe.value;
  const scrollX = typeof window === "undefined" ? 0 : window.scrollX;
  const scrollY = typeof window === "undefined" ? 0 : window.scrollY;

  return {
    direction: "ltr",
    height: axis === "y" ? "200dvh" : "100dvh",
    left: axis === "x" ? `calc(${scrollX}px + ${containerOffset}dvw)` : `${scrollX}px`,
    overflowX: axis === "x" ? "auto" : "hidden",
    overflowY: axis === "y" ? "auto" : "hidden",
    overscrollBehaviorX: axis === "x" ? "contain" : "none",
    overscrollBehaviorY: axis === "y" ? "contain" : "none",
    position: "absolute",
    scrollbarWidth: "none",
    // Snapping is only switched off while a sheet that cannot be dismissed changes its geometry.
    // Changing it during a swipe away would cancel Safari's momentum without a `scrollend`.
    scrollSnapType: !isDismissable.value && isTransitioning.value ? "none" : `${axis} mandatory`,
    top: axis === "y" ? `calc(${scrollY}px + ${containerOffset}dvh)` : `${scrollY}px`,
    width: axis === "x" ? "200dvw" : "100dvw",
  };
});

const stageStyle = computed<CSSProperties>(() => {
  const { axis } = swipe.value;
  const [x, y] = POSITION_ALIGNMENT[placement.value];

  return {
    alignItems: axis === "y" ? x : y,
    display: "flex",
    flexDirection: axis === "y" ? "column" : "row",
    height: "100dvh",
    justifyContent: axis === "y" ? y : x,
    left: axis === "x" ? stageStart.value : "0px",
    position: "absolute",
    top: axis === "y" ? stageStart.value : "0px",
    width: "100dvw",
  };
});

/**
 * The page's own direction, read where the overlay inherits it, and handed back to the panel: the
 * scroller set it aside for its physical geometry, and the content inside still reads its way.
 */
const direction = shallowRef<"ltr" | "rtl">("ltr");

/**
 * Room to overscroll past the edge the sheet rests on, as padding outside its box and a negative
 * margin to take it back: pulled past its full size, the sheet keeps moving and snaps back rather
 * than stopping dead. Not for a detached sheet, which has a gap to show.
 */
const contentStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = { direction: direction.value };

  if (isDetached.value) return style;

  const inset = swipe.value.axis === "y" ? "100vh" : "100vw";
  const edge = placement.value.charAt(0).toUpperCase() + placement.value.slice(1);

  return { ...style, [`margin${edge}`]: `-${inset}`, [`padding${edge}`]: inset };
});

/**
 * Keep the sheet where it is on screen when the geometry switches between clamped and not, by
 * moving the scroll by as much as the stage moved.
 */
let stageOffsetBefore: number | null = null;

const stageOffset = () => {
  const node = stage.value;

  if (!node) return null;

  return swipe.value.axis === "y" ? node.offsetTop : node.offsetLeft;
};

watch(
  isClamped,
  () => {
    stageOffsetBefore = stageOffset();
  },
  { flush: "pre" },
);

watch(
  isClamped,
  () => {
    const after = stageOffset();
    const node = scroller.value;

    if (stageOffsetBefore === null || after === null || !node) return;

    const delta = after - stageOffsetBefore;

    if (swipe.value.axis === "y") node.scrollTop += delta;
    else node.scrollLeft += delta;

    stageOffsetBefore = null;
  },
  { flush: "post" },
);

const styles = computed(() => slots.value.content({ class: props.class }));

/**
 * Reported upward rather than measured from above: the panel is what the overlay's modal machinery
 * acts on — the dismiss boundary, the subtree left visible to assistive technology, the focus scope.
 */
const setElement = (next: unknown) => {
  element.value = (next as HTMLElement | null) ?? null;
  overlay?.registerContentElement(element.value);

  const host = element.value?.closest('[data-slot="sheet-overlay"]')?.parentElement;

  if (host) direction.value = getComputedStyle(host).direction === "rtl" ? "rtl" : "ltr";
};

const setScroller = (next: unknown) => {
  scroller.value = (next as HTMLElement | null) ?? null;
};

const setStage = (next: unknown) => {
  stage.value = (next as HTMLElement | null) ?? null;
};

const onKeydown = (event: KeyboardEvent) => overlay?.onKeydown(event);
</script>

<template>
  <div
    :ref="setScroller"
    :class="slots.scroller()"
    data-sheet-scroll
    data-slot="sheet-scroller"
    :style="scrollerStyle"
  >
    <div aria-hidden="true" :style="startSnap" />
    <div
      :ref="setStage"
      :class="slots.stage()"
      :data-placement="placement"
      data-slot="sheet-stage"
      :style="stageStyle"
    >
      <div
        :ref="setElement"
        :class="styles"
        :data-detached="dataAttr(isDetached)"
        :data-entering="dataAttr(overlay?.isEntering.value)"
        :data-exiting="dataAttr(overlay?.isExiting.value)"
        :data-expanded="dataAttr(overlay?.isExpanded.value)"
        :data-placement="placement"
        data-slot="sheet-content"
        :style="contentStyle"
        @keydown="onKeydown"
      >
        <OverlayDismissButton v-if="isDismissable && overlay" :close="overlay.close" />
        <slot />
      </div>
    </div>
    <div aria-hidden="true" :style="endSnap" />
  </div>
</template>
