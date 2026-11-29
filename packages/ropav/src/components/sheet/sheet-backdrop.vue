<script setup lang="ts" vapor>
import type { SheetBackdropProps } from "./sheet.types";
import type { CSSProperties } from "vue";

import { sheetVariants } from "@ropav/styles";
import { computed, nextTick, onScopeDispose, shallowRef, watch } from "vue";

import { provideFocusResponder } from "../../composables/focus-responder";
import { providePressResponder } from "../../composables/press-responder";
import { useId } from "../../composables/use-id";
import { useModalOverlay } from "../../composables/use-modal-overlay";
import { usePortal } from "../../composables/use-portal";
import { dataAttr } from "../../utils/assertion";
import { isIOS, isWebKit } from "../../utils/platform";

import {
  calcToPx,
  getSwipeConfig,
  nextFrame,
  registerSheet,
  scrollAlongAxis,
  sheetStack,
  snapPointLength,
  snapScrollPosition,
  supportsViewTimeline,
  timelineName,
  viewportLength,
  viewportPadding,
} from "./sheet-stage";
import { provideSheetContext, provideSheetOverlayContext, useSheetContext } from "./sheet.context";

// The three-state booleans declare an explicit `undefined` default so an absent prop stays absent
// rather than reading as a deliberate `false`.
const props = withDefaults(defineProps<SheetBackdropProps>(), {
  isEntering: undefined,
  isExiting: undefined,
});

defineSlots<{ default?: () => unknown }>();

const context = useSheetContext();
const { isDismissable, placement, state } = context;

const overlayElement = shallowRef<HTMLElement | null>(null);
const contentElement = shallowRef<HTMLElement | null>(null);

const swipe = computed(() => getSwipeConfig(placement.value));

/* -------------------------------------------------------------------------------------------------
 * The scroll the sheet opens and closes by
 * -----------------------------------------------------------------------------------------------*/

/** The longest a scroll is waited on, for one the browser never reports the end of. */
const SCROLL_BUDGET = 2000;

/**
 * Resolves once the scroller stops: on `scrollend`, or once it has gone a moment without scrolling —
 * a scroll to where it already was reports no end, and neither does one cut off part way.
 */
const scrollSettled = (scroller: HTMLElement) =>
  new Promise<void>((resolve) => {
    let done = false;
    let idle: ReturnType<typeof setTimeout> | undefined;

    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(idle);
      clearTimeout(budget);
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("scrollend", finish);
      resolve();
    };

    const onScroll = () => {
      clearTimeout(idle);
      idle = setTimeout(finish, 150);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("scrollend", finish, { once: true });
    idle = setTimeout(finish, 150);

    const budget = setTimeout(finish, SCROLL_BUDGET);
  });

/** Whether any of the dialog is on screen, as the observer last saw it. */
let isVisible = false;

const isExpanded = shallowRef(false);

const scrollerOf = (overlay: HTMLElement) =>
  overlay.querySelector<HTMLElement>("[data-sheet-scroll]");

/**
 * Scroll the sheet in from where it mounted, which is its exited position, to where it rests: the
 * first snap point when it has them, entered fully otherwise.
 */
const enter = async (overlay: HTMLElement) => {
  const scroller = scrollerOf(overlay);

  if (!scroller) return;

  const { after, axis, enteredScroll, maxScroll } = swipe.value;
  const viewport = viewportLength(after, axis);
  const initial = overlay.querySelector("[data-sheet-initial]");

  const scrollToRest = (smooth: boolean) => {
    if (!initial) {
      scrollAlongAxis(scroller, axis, (enteredScroll / 100) * viewport, smooth);

      return;
    }

    const target = snapScrollPosition(scroller, initial, axis, after ? "start" : "end");

    scrollAlongAxis(scroller, axis, target, smooth);
  };

  if (enteredScroll === 0) {
    // Resting at scroll 0 means it mounts already entered: jump out first, then come back in on the
    // next frame. Both in one task can leave the browser stuck where it jumped to.
    scrollAlongAxis(scroller, axis, (maxScroll / 100) * viewport);
    await nextFrame();
  }

  scrollToRest(true);
  await scrollSettled(scroller);
};

/**
 * Scroll the sheet out the way it came, and resolve once the observer has seen it leave. A sheet
 * already swiped out of sight has nothing left to scroll.
 */
const exit = async (overlay: HTMLElement) => {
  const scroller = scrollerOf(overlay);

  if (!scroller) return;

  if (!isVisible) {
    // Desktop Safari keeps a momentum scroll going and would hand it to the sheet behind; let it end.
    if (isWebKit() && !isIOS()) await scrollSettled(scroller);

    return;
  }

  const { after, axis, before, enteredScroll, maxScroll } = swipe.value;
  const viewport = viewportLength(after, axis);
  const current = axis === "y" ? scroller.scrollTop : scroller.scrollLeft;
  const maxScrollPx = (maxScroll / 100) * viewport;
  const target =
    after && !before
      ? 0
      : before && !after
        ? maxScrollPx
        : current > (enteredScroll / 100) * viewport
          ? maxScrollPx
          : 0;

  const gone = new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, SCROLL_BUDGET);

    overlay.addEventListener(
      "rp-sheet-close",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

  scrollAlongAxis(scroller, axis, target, true);
  await gone;
};

/* -------------------------------------------------------------------------------------------------
 * Present, entering, exiting
 * -----------------------------------------------------------------------------------------------*/

const isPresentState = shallowRef(false);
const isEnteringState = shallowRef(false);
const isExitingState = shallowRef(false);

/** Bumped by every change of direction, so a scroll that was overtaken does not report back. */
let generation = 0;

watch(
  () => state.isOpen.value,
  async (isOpen) => {
    const current = ++generation;

    if (isOpen) {
      isExitingState.value = false;
      isEnteringState.value = true;
      isPresentState.value = true;

      // The overlay and the observer below have to exist before the scroll in starts.
      await nextTick();
      await nextFrame();

      if (current !== generation || !overlayElement.value) return;

      await enter(overlayElement.value);

      if (current === generation) isEnteringState.value = false;

      return;
    }

    if (!isPresentState.value) return;

    isEnteringState.value = false;
    isExitingState.value = true;

    // The exit is measured against the geometry the closing sheet takes — a sheet that could not be
    // dismissed gives its full travel back now — so it waits for that to be laid out first.
    await nextTick();
    await nextFrame();

    if (current !== generation) return;

    if (overlayElement.value) await exit(overlayElement.value);

    if (current !== generation) return;

    isPresentState.value = false;
    isExitingState.value = false;
  },
  { immediate: true },
);

const isPresent = computed(() => isPresentState.value || props.isExiting === true);
const isEntering = computed(() => props.isEntering ?? isEnteringState.value);
const isExiting = computed(() => props.isExiting ?? isExitingState.value);

/* -------------------------------------------------------------------------------------------------
 * The observer, and the place in the stack
 * -----------------------------------------------------------------------------------------------*/

const id = useId();

const stackIndex = computed(() =>
  Math.max(
    0,
    sheetStack.value.findIndex((entry) => entry.id === id.value),
  ),
);

/** The sheets open above this one, which it steps back behind as each comes in. */
const descendants = computed(() => sheetStack.value.slice(stackIndex.value + 1));

watch(
  overlayElement,
  (overlay, _previous, onCleanup) => {
    if (!overlay) return;

    const { after, axis, enteredScroll, maxScroll, viewDirection, viewIterations, viewRange } =
      swipe.value;

    // A sheet resting at scroll 0 mounts already entered. Moved to the exited position before
    // anything watches it, or the observer would see it in and then out, and close it.
    const scroller = scrollerOf(overlay);

    if (enteredScroll === 0 && scroller) {
      scrollAlongAxis(scroller, axis, (maxScroll / 100) * viewportLength(after, axis));
    }

    // iOS shows content past the reported viewport, behind the toolbar, so the sheet counts as gone
    // only once that is cleared too.
    const rootMargin = `0px 0px ${calcToPx(viewportPadding(after, axis))}px 0px`;
    let hasEntered = false;

    // Without an observer (jsdom) a swipe is never noticed; everything else still works.
    if (typeof IntersectionObserver === "undefined") {
      const unregister = registerSheet({
        direction: viewDirection,
        id: id.value,
        iterations: viewIterations,
        range: viewRange,
      });

      onCleanup(unregister);

      return;
    }

    let hasLeft = false;

    // Swiped, or scrolled, out of sight: that is a close, whoever started it.
    const leave = () => {
      if (hasLeft) return;

      hasLeft = true;
      state.close();
      overlay.dispatchEvent(new CustomEvent("rp-sheet-close"));
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;

        isExpanded.value = entry.intersectionRatio >= 1;
        isVisible = entry.intersectionRatio > 0;
        hasEntered ||= isVisible;

        if (hasEntered && !isVisible) leave();
      },
      { rootMargin, threshold: [0, 1] },
    );

    const dialog = overlay.querySelector("[data-sheet-content]");

    if (dialog) observer.observe(dialog);

    /**
     * A sheet that stops exactly on the edge of the screen touches it with no area, which counts as
     * intersecting: its ratio falls to 0 without crossing a threshold, and the observer says
     * nothing. WebKit stops there often. So once a scroll ends, a sheet with nothing left on
     * screen has left, whatever the observer last said.
     */
    const onScrollend = () => {
      if (!hasEntered || !dialog) return;

      const box = dialog.getBoundingClientRect();
      const reach = calcToPx(viewportPadding(after, axis));
      const shown =
        axis === "y"
          ? Math.min(box.bottom, innerHeight + reach) - Math.max(box.top, 0)
          : Math.min(box.right, innerWidth) - Math.max(box.left, 0);

      if (shown <= 0) {
        isVisible = false;
        leave();
      }
    };

    scroller?.addEventListener("scrollend", onScrollend);

    const unregister = registerSheet({
      direction: viewDirection,
      id: id.value,
      iterations: viewIterations,
      range: viewRange,
    });

    onCleanup(() => {
      observer.disconnect();
      scroller?.removeEventListener("scrollend", onScrollend);
      unregister();
      isVisible = false;
      isExpanded.value = false;
    });
  },
  { flush: "post" },
);

onScopeDispose(() => {
  generation += 1;
});

/* -------------------------------------------------------------------------------------------------
 * The modal machinery
 * -----------------------------------------------------------------------------------------------*/

/**
 * The machinery is owned here but acts on the **panel**: a press beside it is outside the sheet and
 * dismisses it. A sheet that cannot be dismissed ignores Escape as well, and cannot be swiped away.
 */
const overlay = useModalOverlay({
  isDismissable: () => isDismissable.value,
  isKeyboardDismissDisabled: () => !isDismissable.value,
  isOpen: () => state.isOpen.value,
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
  ...sheetVariants({ placement: placement.value, variant: props.variant }),
}));

provideSheetContext({ ...context, slots });

provideSheetOverlayContext({
  close: state.close,
  descendants,
  isEntering,
  isExiting,
  isExpanded: computed(() => isExpanded.value),
  onKeydown: overlay.onKeydown,
  registerContentElement: (element) => {
    contentElement.value = element;
  },
  stackIndex,
  swipe,
});

/**
 * Where along the sheet's way in the page starts to dim: from the first pixel, or for a sheet with
 * snap points from its last one, so the page stays clear while the sheet rests part way and dims
 * only as the sheet is drawn out past them. A sheet that leaves by the start edge runs the range
 * the other way.
 */
const dimRange = computed(() => {
  const { before, viewRange } = swipe.value;
  const points = context.snapPoints.value;
  const last = points.at(-1);
  const start = last === undefined ? "0%" : snapPointLength(last);

  if (!before) return `${viewRange} ${start} ${viewRange} 100%`;

  return `${viewRange} calc(100% - 100%) ${viewRange} calc(100% - ${start})`;
});

/**
 * The dimming layer fades with the sheet's own position, on the dialog's view timeline: the further
 * the sheet is swiped out, the lighter the page behind it. Where view timelines are missing, it
 * fades on a clock as the sheet opens and closes instead.
 */
const dimStyle = computed<CSSProperties>(() => {
  const { viewDirection, viewIterations } = swipe.value;

  if (supportsViewTimeline) {
    return {
      animationComposition: "replace",
      animationDirection: viewDirection,
      animationFillMode: "both",
      animationIterationCount: viewIterations,
      animationName: "rp-sheet-backdrop",
      animationRange: dimRange.value,
      animationTimeline: timelineName(stackIndex.value),
      animationTimingFunction: "linear",
    } as CSSProperties;
  }

  if (!isEntering.value && !isExiting.value) return {};

  return {
    animationDirection: isExiting.value ? "reverse" : "normal",
    animationDuration: "300ms",
    animationFillMode: "both",
    // Gated on motion like every other animation: under reduced motion the name is invalid.
    animationName: "var(--rp-motion) rp-sheet-backdrop",
    animationTimingFunction: "linear",
  };
});

// The component's own container wins over the nearest `PortalProvider`'s, which wins over the body.
const portal = usePortal();
const target = computed(() => props.portalContainer ?? portal.container.value);

const setOverlayElement = (next: unknown) => {
  overlayElement.value = (next as HTMLElement | null) ?? null;
};

/**
 * Anchored to the document rather than fixed, so iOS Safari does not clip it, and as large as the
 * page. The stage inside is placed where the page is scrolled to.
 */
const overlayStyle = computed(() => [
  props.style,
  overlay.viewportStyle.value,
  {
    "--sheet-scroll-padding-x": "calc(100vw - var(--visual-viewport-width))",
    "--sheet-scroll-padding-y": "calc(100dvh - var(--visual-viewport-height))",
  },
]);
</script>

<template>
  <Teleport v-if="isPresent" :to="target">
    <div
      :ref="setOverlayElement"
      :class="slots.overlay({ class: props.class })"
      :data-entering="dataAttr(isEntering)"
      :data-exiting="dataAttr(isExiting)"
      :data-expanded="dataAttr(isExpanded)"
      :data-placement="placement"
      data-slot="sheet-overlay"
      :data-stack-index="stackIndex"
      :style="overlayStyle"
    >
      <div
        :class="slots.backdrop()"
        :data-entering="dataAttr(isEntering)"
        :data-exiting="dataAttr(isExiting)"
        data-slot="sheet-backdrop"
        :data-stack-index="stackIndex"
        :style="dimStyle"
      />
      <slot />
    </div>
  </Teleport>
</template>
