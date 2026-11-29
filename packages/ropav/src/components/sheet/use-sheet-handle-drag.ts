import type { SheetPlacement } from "./sheet.types";
import type { MaybeRefOrGetter } from "vue";

import { onScopeDispose, toValue, watch } from "vue";

import { snapScrollPosition } from "./sheet-stage";

/**
 * A pointer dragging the handle scrolls the sheet's stage, the same thing a finger on the panel
 * does natively — which a mouse, having no swipe to scroll with, otherwise could not. Letting go
 * eases the sheet to rest, or out when it was pulled far or fast enough.
 *
 * The release takes half a second along `cubic-bezier(0.32, 0.72, 0, 1)`, which leaves fast and
 * settles slowly, so the sheet carries on from the speed of the drag rather than starting again.
 */

/** A flick faster than this, in pixels per millisecond, dismisses whatever the distance. */
export const HANDLE_DRAG_VELOCITY = 0.4;
/** How much of the visible sheet a drag has to cover to dismiss it. */
export const SHEET_CLOSE_THRESHOLD = 0.25;
/**
 * How long a pointer may rest before letting go and still flick. One that is not moving sends no
 * events, so the last move's speed would otherwise stand however long it was held still.
 */
const HANDLE_FLICK_WINDOW_MS = 100;
const SHEET_RELEASE_MS = 500;

const bezierComponent = (time: number, start: number, end: number) => {
  const a = 1 - 3 * end + 3 * start;
  const b = 3 * end - 6 * start;
  const c = 3 * start;

  return ((a * time + b) * time + c) * time;
};

const bezierSlope = (time: number, start: number, end: number) => {
  const a = 1 - 3 * end + 3 * start;
  const b = 3 * end - 6 * start;
  const c = 3 * start;

  return 3 * a * time * time + 2 * b * time + c;
};

/** `cubic-bezier(0.32, 0.72, 0, 1)` at a point in unit time, solved by Newton's method. */
export const sheetReleaseEase = (time: number): number => {
  if (time <= 0) return 0;
  if (time >= 1) return 1;

  let solved = time;

  for (let iteration = 0; iteration < 8; iteration++) {
    const error = bezierComponent(solved, 0.32, 0) - time;
    const slope = bezierSlope(solved, 0.32, 0);

    if (Math.abs(error) < 1e-4 || slope === 0) break;
    solved = Math.min(1, Math.max(0, solved - error / slope));
  }

  return bezierComponent(solved, 0.72, 1);
};

export interface SheetDismissInput {
  /** The scroll position the drag ended at. */
  current: number;
  /** How long the drag took, in milliseconds. */
  elapsed: number;
  /** The scroll length past the viewport — where a sheet leaving by the far edge ends. */
  extent: number;
  isDismissable: boolean;
  /** The scroll position the sheet rested at when the drag began. */
  rest: number;
  /** The sheet's length along the axis. */
  size: number;
  placement: SheetPlacement;
  /** How far the pointer travelled, in pixels, signed along the axis. */
  travel: number;
  /** The viewport's length along the axis. */
  viewport: number;
}

/** Where a released handle sends the sheet: back to rest, or out by its own edge. */
export const sheetDismissTarget = (input: SheetDismissInput): number => {
  const { current, elapsed, extent, isDismissable, placement, rest, size, travel, viewport } =
    input;
  // A bottom or right sheet leaves through scroll 0; a top or left one at the far end.
  const towardsStart = placement === "bottom" || placement === "right";
  const pointerDragged = towardsStart ? travel : -travel;
  const scrollDragged = towardsStart ? rest - current : current - rest;
  const dragged = Math.max(pointerDragged, scrollDragged);
  const closed = towardsStart ? 0 : Math.max(0, extent);

  if (!isDismissable || dragged <= 0) return rest;

  const visible = size > 0 ? Math.min(size, viewport) : 0;
  const velocity = elapsed > 0 ? Math.abs(travel) / elapsed : 0;

  if (
    velocity > HANDLE_DRAG_VELOCITY ||
    (visible > 0 && dragged >= visible * SHEET_CLOSE_THRESHOLD)
  ) {
    return closed;
  }

  return rest;
};

/** The snap position a release lands on: the nearest, or the next one along a flick. */
export const nearestSheetSnap = (
  targets: number[],
  current: number,
  velocity: number,
): number | null => {
  if (targets.length === 0) return null;

  if (velocity > HANDLE_DRAG_VELOCITY) {
    const lower = targets.filter((target) => target < current - 0.5);

    if (lower.length > 0) return Math.max(...lower);
  }

  if (velocity < -HANDLE_DRAG_VELOCITY) {
    const higher = targets.filter((target) => target > current + 0.5);

    if (higher.length > 0) return Math.min(...higher);
  }

  return targets.reduce((best, target) =>
    Math.abs(target - current) < Math.abs(best - current) ? target : best,
  );
};

/**
 * Every position the scroller can snap to, measured off the sheet's own markers: the two extremes
 * and the snap points. Only those, as the browser sees it: anything of the caller's that snaps sits
 * in the body, a scroller of its own, and counted here it would pull a release off to a place the
 * browser then snaps away from.
 */
export const sheetSnapTargets = (scroller: HTMLElement, axis: "x" | "y"): number[] => {
  const targets: number[] = [];

  for (const node of scroller.querySelectorAll<HTMLElement>(
    "[data-sheet-snap], [data-sheet-detent]",
  )) {
    const align = node.style.scrollSnapAlign || getComputedStyle(node).scrollSnapAlign;

    if (!align || align.startsWith("none")) continue;

    const position = snapScrollPosition(scroller, node, axis, align);

    if (Number.isFinite(position)) targets.push(position);
  }

  return targets;
};

const reducedMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The cancel for whatever eased scroll is running on each scroller. */
const running = new WeakMap<HTMLElement, () => void>();

const cancelSheetScroll = (scroller: HTMLElement) => {
  running.get(scroller)?.();
  running.delete(scroller);
  scroller.removeAttribute("data-handle-dragging");
};

/** Ease the scroller to `to`; snapping stays off until it arrives, or it would pull back each frame. */
const animateSheetScroll = (
  scroller: HTMLElement,
  axis: "x" | "y",
  from: number,
  to: number,
  onComplete: () => void,
) => {
  cancelSheetScroll(scroller);
  scroller.setAttribute("data-handle-dragging", "");

  const set = (value: number) => {
    if (axis === "y") scroller.scrollTop = value;
    else scroller.scrollLeft = value;
  };

  const complete = () => {
    running.delete(scroller);
    scroller.removeAttribute("data-handle-dragging");
    onComplete();
  };

  if (reducedMotion() || Math.abs(to - from) < 0.5) {
    set(to);
    complete();

    return;
  }

  let cancelled = false;
  let frame = 0;
  const start = performance.now();

  const step = (now: number) => {
    if (cancelled) return;

    const progress = Math.min(1, Math.max(0, (now - start) / SHEET_RELEASE_MS));

    set(from + (to - from) * sheetReleaseEase(progress));

    if (progress < 1) frame = requestAnimationFrame(step);
    else complete();
  };

  frame = requestAnimationFrame(step);
  running.set(scroller, () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  });
};

interface DragState {
  axis: "x" | "y";
  handle: HTMLElement;
  last: number;
  lastTime: number;
  origin: number;
  pointerId: number;
  /** The scroll position when the drag began. */
  scroll: number;
  scroller: HTMLElement;
  startedAt: number;
  velocity: number;
}

export interface UseSheetHandleDragOptions {
  placement: MaybeRefOrGetter<SheetPlacement>;
  isDismissable: MaybeRefOrGetter<boolean>;
  isOpen: MaybeRefOrGetter<boolean>;
  /** Whether the sheet has snap points, which a release lands on instead of rest or out. */
  hasSnapPoints?: MaybeRefOrGetter<boolean>;
  close: () => void;
}

export const useSheetHandleDrag = (options: UseSheetHandleDragOptions) => {
  let drag: DragState | null = null;
  let lastScroller: HTMLElement | null = null;

  const axis = () => {
    const placement = toValue(options.placement);

    return placement === "left" || placement === "right" ? "x" : "y";
  };

  const reset = () => {
    if (drag) {
      drag.handle.removeAttribute("data-dragging");
      if (drag.handle.hasPointerCapture?.(drag.pointerId)) {
        drag.handle.releasePointerCapture(drag.pointerId);
      }
    }

    drag = null;
    if (lastScroller) cancelSheetScroll(lastScroller);
  };

  // Opening or closing under a drag ends it.
  watch(() => toValue(options.isOpen), reset);
  onScopeDispose(reset);

  const onPointerdown = (event: PointerEvent) => {
    if (event.button !== 0 || drag) return;

    const handle = event.currentTarget as HTMLElement;
    const scroller = handle.closest<HTMLElement>("[data-sheet-scroll]");

    if (!scroller) return;

    const along = axis();
    const origin = along === "y" ? event.clientY : event.clientX;

    event.preventDefault();

    if (lastScroller) cancelSheetScroll(lastScroller);
    lastScroller = scroller;
    cancelSheetScroll(scroller);
    handle.setPointerCapture?.(event.pointerId);
    handle.setAttribute("data-dragging", "true");
    scroller.setAttribute("data-handle-dragging", "");

    drag = {
      axis: along,
      handle,
      last: origin,
      lastTime: event.timeStamp,
      origin,
      pointerId: event.pointerId,
      scroll: along === "y" ? scroller.scrollTop : scroller.scrollLeft,
      scroller,
      startedAt: event.timeStamp,
      velocity: 0,
    };
  };

  const onPointermove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return;

    const point = drag.axis === "y" ? event.clientY : event.clientX;
    const elapsed = event.timeStamp - drag.lastTime;

    if (elapsed > 0) drag.velocity = (point - drag.last) / elapsed;

    drag.last = point;
    drag.lastTime = event.timeStamp;

    const next = drag.scroll - (point - drag.origin);

    if (drag.axis === "y") drag.scroller.scrollTop = next;
    else drag.scroller.scrollLeft = next;
  };

  const finish = (event: PointerEvent, cancelled = false) => {
    const state = drag;

    if (!state || event.pointerId !== state.pointerId) return;

    drag = null;
    state.handle.removeAttribute("data-dragging");
    if (state.handle.hasPointerCapture?.(event.pointerId)) {
      state.handle.releasePointerCapture(event.pointerId);
    }

    // Read where it was dragged to before snapping can pull the sheet back.
    const { scroller } = state;
    const current = state.axis === "y" ? scroller.scrollTop : scroller.scrollLeft;
    const point = state.axis === "y" ? event.clientY : event.clientX;
    const dialog = scroller.querySelector<HTMLElement>("[data-sheet-content]");
    const box = dialog?.getBoundingClientRect();
    const extent =
      state.axis === "y"
        ? scroller.scrollHeight - scroller.clientHeight
        : scroller.scrollWidth - scroller.clientWidth;
    const placement = toValue(options.placement);
    const isDismissable = toValue(options.isDismissable);
    const velocity = event.timeStamp - state.lastTime > HANDLE_FLICK_WINDOW_MS ? 0 : state.velocity;
    // A bottom or right sheet is out of sight at scroll 0; a top or left one at the far end.
    const exited = placement === "bottom" || placement === "right" ? 0 : Math.max(0, extent);

    const target = cancelled
      ? state.scroll
      : toValue(options.hasSnapPoints)
        ? nearestSheetSnap(sheetSnapTargets(scroller, state.axis), current, velocity)
        : sheetDismissTarget({
            current,
            elapsed: event.timeStamp - state.startedAt,
            extent,
            isDismissable,
            placement,
            rest: state.scroll,
            size: (state.axis === "y" ? box?.height : box?.width) ?? 0,
            travel: point - state.origin,
            viewport: state.axis === "y" ? innerHeight : innerWidth,
          });

    if (target === null) {
      scroller.removeAttribute("data-handle-dragging");

      return;
    }

    animateSheetScroll(scroller, state.axis, current, target, () => {
      // A panel touching the viewport's edge can stay intersecting at zero area — WebKit reports it
      // so — and the observer never sees it gone: a release that sent it out closes it. Only a
      // sheet that can be dismissed: one that cannot rests its smallest point where the exit was.
      if (
        !cancelled &&
        isDismissable &&
        Math.abs(target - exited) < 0.5 &&
        scroller.isConnected &&
        toValue(options.isOpen)
      ) {
        options.close();
      }
    });
  };

  return {
    onLostpointercapture: (event: PointerEvent) => finish(event, true),
    onPointercancel: (event: PointerEvent) => finish(event, true),
    onPointerdown,
    onPointermove,
    onPointerup: (event: PointerEvent) => finish(event),
  };
};
