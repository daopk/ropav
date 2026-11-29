import type { SheetPlacement } from "./sheet.types";

import { shallowRef } from "vue";

import { isIOS, isWebKit } from "../../utils/platform";

/**
 * The geometry a sheet is swiped by, ported from React Aria's `Sheet` (react-aria-components 1.22).
 *
 * The panel lives in an oversized scroll container. Scrolling slides a viewport-sized stage, which
 * holds the panel, on and off the screen along the swipe axis, so the browser drives the swipe
 * itself — momentum, the overscroll bounce, snapping. The container is two viewports long; the
 * real viewport looks onto it. Snap markers at the two extremes are the entered and the exited
 * resting positions.
 */
export interface SheetSwipeConfig {
  axis: "x" | "y";
  /** Whether the sheet leaves towards the start edge (the top or the left). */
  before: boolean;
  /** Whether the sheet leaves towards the end edge (the bottom or the right). */
  after: boolean;
  /** The scroll travel, in viewports × 100. Each side the sheet can leave by adds a viewport. */
  maxScroll: number;
  /** Where the sheet rests entered, in viewports × 100. */
  enteredScroll: number;
  /** Where the container is offset so the rest position lands in the real viewport. */
  containerOffset: number;
  /**
   * The view-timeline range the panel crosses: `entry` for one coming in at the end edge, `exit`
   * for one at the start edge. Direction is picked so progress 0 is exited and 1 is entered.
   */
  viewRange: "entry" | "exit" | "cover";
  viewDirection: "normal" | "reverse" | "alternate";
  viewIterations: number;
}

export const getSwipeConfig = (placement: SheetPlacement): SheetSwipeConfig => {
  const axis = placement === "top" || placement === "bottom" ? "y" : "x";
  const before = placement === "top" || placement === "left";
  const after = placement === "bottom" || placement === "right";

  return {
    after,
    axis,
    before,
    // A sheet that leaves only towards the start edge rests at scroll 0 and is swiped towards the
    // far end to go; every other one rests a viewport in.
    containerOffset: before && !after ? -100 : 0,
    enteredScroll: before && !after ? 0 : 100,
    maxScroll: (Number(before) + Number(after)) * 100,
    viewDirection: before && after ? "alternate" : before ? "reverse" : "normal",
    viewIterations: before && after ? 2 : 1,
    viewRange: before && after ? "cover" : before ? "exit" : "entry",
  };
};

/** A snap point as a CSS length: a number is pixels. */
export const snapPointLength = (point: number | string): string =>
  typeof point === "number" ? `${point}px` : point;

/** The resting flex alignment, [x, y], for each edge. */
export const POSITION_ALIGNMENT: Record<SheetPlacement, [string, string]> = {
  bottom: ["center", "flex-end"],
  left: ["flex-start", "center"],
  right: ["flex-end", "center"],
  top: ["center", "flex-start"],
};

/**
 * Room past the bottom of the viewport on iOS Safari, where more than `100lvh` shows behind the
 * floating toolbar. A bottom sheet has to scroll that far as well before it is out of sight.
 */
const IOS_VIEWPORT_PADDING = "calc(100lvh - 100svh + 58px)";

export const viewportPadding = (after: boolean, axis: "x" | "y"): string =>
  after && axis === "y" && isIOS() && isWebKit() ? IOS_VIEWPORT_PADDING : "0px";

const reduceMotion = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const scrollAlongAxis = (
  element: HTMLElement,
  axis: "x" | "y",
  value: number,
  smooth = false,
): void => {
  const behavior: ScrollBehavior | undefined = smooth && !reduceMotion() ? "smooth" : undefined;

  // jsdom has no element scrolling at all.
  if (typeof element.scrollTo !== "function") return;

  element.scrollTo(axis === "y" ? { behavior, top: value } : { behavior, left: value });
};

/**
 * Where the scroller has to be for `marker` to rest at its snap edge, `scroll-margin` included.
 *
 * Measured from the rendered marker, so a snap position may be any CSS length — a percentage of the
 * sheet included.
 */
export const snapScrollPosition = (
  scroller: HTMLElement,
  marker: Element,
  axis: "x" | "y",
  align: string,
): number => {
  const markerRect = marker.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const style = getComputedStyle(marker);
  const edge = align.split(" ")[0];

  if (axis === "y") {
    if (edge === "end") {
      const margin = Number.parseFloat(style.scrollMarginBottom) || 0;

      return (
        markerRect.bottom - scrollerRect.top + scroller.scrollTop + margin - scroller.clientHeight
      );
    }

    const margin = Number.parseFloat(style.scrollMarginTop) || 0;

    return markerRect.top - scrollerRect.top + scroller.scrollTop - margin;
  }

  if (edge === "end") {
    const margin = Number.parseFloat(style.scrollMarginRight) || 0;

    return (
      markerRect.right - scrollerRect.left + scroller.scrollLeft + margin - scroller.clientWidth
    );
  }

  const margin = Number.parseFloat(style.scrollMarginLeft) || 0;

  return markerRect.left - scrollerRect.left + scroller.scrollLeft - margin;
};

/** A `calc()` resolved to pixels by laying it out, for a length no script can compute itself. */
export const calcToPx = (calc: string): number => {
  if (!calc.startsWith("calc(")) return Number.parseFloat(calc) || 0;

  const measure = document.createElement("div");

  measure.inert = true;
  measure.style.cssText = `position:absolute;top:0;left:0;contain:strict;height:${calc}`;
  document.body.append(measure);

  const height = Number.parseFloat(getComputedStyle(measure).height) || 0;

  measure.remove();

  return height;
};

/** The viewport's length along the axis, past the iOS toolbar for a bottom sheet. */
export const viewportLength = (after: boolean, axis: "x" | "y"): number =>
  axis === "y" ? innerHeight + calcToPx(viewportPadding(after, axis)) : innerWidth;

/** The next frame, or the next task where there are no frames to wait for. */
export const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 0);
  });

export const supportsViewTimeline =
  typeof CSS !== "undefined" &&
  typeof CSS.supports === "function" &&
  CSS.supports("animation-timeline: view()");

export const timelineName = (index: number): string => `--sheet-timeline-${index}`;

/* -------------------------------------------------------------------------------------------------
 * The stack of open sheets
 * -----------------------------------------------------------------------------------------------*/

export interface SheetStackEntry {
  id: string;
  range: SheetSwipeConfig["viewRange"];
  direction: SheetSwipeConfig["viewDirection"];
  iterations: number;
}

/**
 * Every mounted sheet, oldest first. A sheet's place in it names its view timeline, which a sheet
 * below reads to step back while one above is shown.
 */
export const sheetStack = shallowRef<SheetStackEntry[]>([]);

/**
 * Hoist every mounted sheet's timeline name to the root, so a sheet can resolve a timeline that is
 * declared on another sheet's dialog rather than on one of its own ancestors.
 */
const publishTimelineScope = () => {
  const names = sheetStack.value.map((_, index) => timelineName(index)).join(", ");

  if (names) document.documentElement.style.setProperty("timeline-scope", names);
  else document.documentElement.style.removeProperty("timeline-scope");
};

export const registerSheet = (entry: SheetStackEntry): (() => void) => {
  sheetStack.value = [...sheetStack.value, entry];
  publishTimelineScope();

  return () => {
    sheetStack.value = sheetStack.value.filter((candidate) => candidate.id !== entry.id);
    publishTimelineScope();
  };
};
