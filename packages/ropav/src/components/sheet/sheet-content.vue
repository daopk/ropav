<script setup lang="ts" vapor>
import type { SheetContentProps } from "./sheet.types";
import type { CSSProperties } from "vue";

import { computed, onScopeDispose, shallowRef, watch } from "vue";

import { dataAttr } from "../../utils/assertion";
import { OverlayDismissButton } from "../overlay";

import {
  POSITION_ALIGNMENT,
  snapPointLength,
  supportsViewTimeline,
  timelineName,
  viewportPadding,
} from "./sheet-stage";
import { useSheetContext, useSheetOverlayContext } from "./sheet.context";

const props = defineProps<SheetContentProps>();

defineSlots<{ default?: () => unknown }>();

const { isDetached, isDismissable, placement, slots, snapPoints, state } = useSheetContext();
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
 * so the scroll travel ends at its smallest snap point, or at the sheet itself when it has none.
 * Opening and closing need the full travel back.
 */
const isClamped = computed(() => !isDismissable.value && !isTransitioning.value);

const hasSnapPoints = computed(() => snapPoints.value.length > 0);

/**
 * How far the sheet scrolls from its smallest snap point to all of it showing: the distance from
 * that point's marker to the far edge of the stage. Read off the rendered markers, so a point may
 * be any CSS length, and off layout offsets, so no transform an animation sets can skew it.
 */
const snapTravel = shallowRef(0);

const measureSnapTravel = () => {
  const box = stage.value;
  const panel = element.value;

  if (!box || !panel) return;

  const { after, axis } = swipe.value;
  const stageSize = axis === "y" ? box.clientHeight : box.clientWidth;
  let travel = 0;

  for (const marker of panel.querySelectorAll<HTMLElement>("[data-sheet-detent]")) {
    let offset = 0;
    let node: HTMLElement | null = marker;

    while (node && node !== box) {
      offset += axis === "y" ? node.offsetTop : node.offsetLeft;
      node = node.offsetParent as HTMLElement | null;
    }

    // A marker sits on its point's start edge for a sheet that leaves by the end edge, and on its
    // end edge for one that leaves by the start: the smallest point is the one that travels most.
    const size = axis === "y" ? marker.offsetHeight : marker.offsetWidth;

    travel = Math.max(travel, after ? stageSize - offset : offset + size);
  }

  snapTravel.value = travel;
};

let travelObserver: ResizeObserver | undefined;

watch(
  // Keyed on the points' values, since an inline array is a new one on every render of the parent.
  [stage, element, () => !isDismissable.value && snapPoints.value.join(" ")],
  ([box, panel, key]) => {
    travelObserver?.disconnect();
    travelObserver = undefined;

    if (!box || !panel || key === false || key === "") return;

    measureSnapTravel();

    if (typeof ResizeObserver === "undefined") return;

    travelObserver = new ResizeObserver(measureSnapTravel);
    travelObserver.observe(box);
    travelObserver.observe(panel);
  },
  { flush: "post" },
);

onScopeDispose(() => travelObserver?.disconnect());

/**
 * At least a pixel, so the scroller stays scrollable and the browser still shows its own
 * overscroll bounce when there is nowhere to go.
 */
const clampedTravel = computed(
  () => `${hasSnapPoints.value ? Math.max(1, snapTravel.value) : 1}px`,
);

/** Where the stage sits in the scroll content: a viewport in, so it can scroll off the start. */
const stageStart = computed(() => {
  const { after, axis } = swipe.value;

  return isClamped.value && after
    ? clampedTravel.value
    : `calc(${viewport.value} + ${viewportPadding(after, axis)})`;
});

const endMarker = computed(() => {
  const { before } = swipe.value;

  if (isClamped.value && before) return `calc(${clampedTravel.value} + ${viewport.value})`;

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

const descendants = computed(() => overlay?.descendants.value ?? []);

const hasDescendants = computed(() => descendants.value.length > 0);

/**
 * Steps the sheet back into the screen behind each sheet opened above it: one animation per sheet
 * above, each on that sheet's own view timeline, so this one recedes as that one comes in and
 * returns as it is swiped away. They accumulate, so a sheet two below steps back twice. Gated on
 * motion like every other animation here: under reduced motion the name is invalid, and none runs.
 */
const stackStyle = computed<CSSProperties>(() => {
  if (!overlay || !supportsViewTimeline || !hasDescendants.value) return {};

  const index = overlay.stackIndex.value;
  const list = (value: (entry: (typeof descendants.value)[number], at: number) => string) =>
    descendants.value.map((entry, at) => value(entry, at)).join(", ");

  return {
    animationComposition: list(() => "accumulate"),
    animationDirection: list((entry) => entry.direction),
    animationFillMode: list(() => "both"),
    animationIterationCount: list((entry) => String(entry.iterations)),
    animationName: `var(--rp-motion) ${list(() => "rp-sheet-scale-back")}`,
    animationRange: list((entry) => entry.range),
    animationTimeline: list((_, at) => timelineName(index + 1 + at)),
    animationTimingFunction: list(() => "linear"),
  } as CSSProperties;
});

/**
 * Room to overscroll past the edge the sheet rests on, as padding outside its box and a negative
 * margin to take it back: pulled past its full size, the sheet keeps moving and snaps back rather
 * than stopping dead. Not for a detached sheet, which has a gap to show.
 */
const contentStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = { direction: direction.value, ...stackStyle.value };

  if (isDetached.value) return style;

  const inset = swipe.value.axis === "y" ? "100vh" : "100vw";
  const edge = placement.value.charAt(0).toUpperCase() + placement.value.slice(1);

  return { ...style, [`margin${edge}`]: `-${inset}`, [`padding${edge}`]: inset };
});

/**
 * The box the snap markers are placed in: the panel less its overscroll padding, so a percentage
 * is of the sheet that shows.
 */
const detentsStyle = computed<CSSProperties>(() => {
  const style: CSSProperties = { inset: "0px", pointerEvents: "none", position: "absolute" };

  if (isDetached.value) return style;

  return { ...style, [placement.value]: swipe.value.axis === "y" ? "100vh" : "100vw" };
});

/**
 * A marker `point` in from the sheet's leading edge. It moves with the sheet, so snapping it with a
 * viewport of `scroll-margin` rests it on the edge of the screen, with exactly `point` of the sheet
 * showing. The point is an inset rather than part of the margin, so a percentage is of the sheet.
 */
const detentStyle = (point: string): CSSProperties => {
  const { after, axis } = swipe.value;
  const viewport = axis === "y" ? "100dvh" : "100dvw";
  const style: CSSProperties = {
    height: "1px",
    position: "absolute",
    scrollSnapAlign: after ? "start" : "end",
    width: "1px",
  };

  if (axis === "y") {
    return after
      ? { ...style, left: "0px", scrollMarginTop: viewport, top: point }
      : { ...style, bottom: point, left: "0px", scrollMarginBottom: viewport };
  }

  return after
    ? { ...style, left: point, scrollMarginLeft: viewport, top: "0px" }
    : { ...style, right: point, scrollMarginRight: viewport, top: "0px" };
};

const detents = computed(() =>
  snapPoints.value.map((point) => detentStyle(snapPointLength(point))),
);

/**
 * Keep the sheet where it is on screen when the geometry switches between clamped and not, by
 * moving the scroll by as much as the stage moved. Both are read before the switch: shrinking the
 * scroll range clamps the scroll position to it before anything here runs again, so a position read
 * after would already have lost the place the sheet was resting at.
 */
let before: { offset: number; scroll: number } | null = null;

const stageOffset = () => {
  const node = stage.value;

  if (!node) return null;

  return swipe.value.axis === "y" ? node.offsetTop : node.offsetLeft;
};

const scrollPosition = (node: HTMLElement) =>
  swipe.value.axis === "y" ? node.scrollTop : node.scrollLeft;

watch(
  isClamped,
  () => {
    const offset = stageOffset();
    const node = scroller.value;

    before = offset === null || !node ? null : { offset, scroll: scrollPosition(node) };
  },
  { flush: "pre" },
);

watch(
  isClamped,
  () => {
    const offset = stageOffset();
    const node = scroller.value;

    if (before === null || offset === null || !node) return;

    const next = before.scroll + offset - before.offset;

    if (swipe.value.axis === "y") node.scrollTop = next;
    else node.scrollLeft = next;

    before = null;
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
};

/**
 * Read once the panel is in the document: its ref is set while the overlay is still being built,
 * before the portal has placed it, when there is no host yet to read the direction from.
 */
watch(
  element,
  (panel) => {
    const host = panel?.closest('[data-slot="sheet-overlay"]')?.parentElement;

    if (host) direction.value = getComputedStyle(host).direction === "rtl" ? "rtl" : "ltr";
  },
  { flush: "post" },
);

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
    <div aria-hidden="true" data-sheet-snap :style="startSnap" />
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
        :data-has-descendants="dataAttr(hasDescendants)"
        :data-placement="placement"
        data-slot="sheet-content"
        :data-snap-points="dataAttr(hasSnapPoints)"
        :style="contentStyle"
        @keydown="onKeydown"
      >
        <OverlayDismissButton v-if="isDismissable && overlay" :close="overlay.close" />
        <div v-if="hasSnapPoints" aria-hidden="true" :style="detentsStyle">
          <div
            v-for="(detent, index) in detents"
            :key="index"
            data-sheet-detent
            :data-sheet-initial="index === 0 ? '' : undefined"
            :style="detent"
          />
        </div>
        <slot />
      </div>
    </div>
    <div aria-hidden="true" data-sheet-snap :style="endSnap" />
  </div>
</template>
