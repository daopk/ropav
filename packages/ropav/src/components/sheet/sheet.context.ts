import type { OverlayTriggerState } from "../../composables/use-overlay-trigger-state";
import type { SheetStackEntry, SheetSwipeConfig } from "./sheet-stage";
import type { SheetPlacement, SheetSnapPoint } from "./sheet.types";
import type { sheetVariants } from "@ropav/styles";
import type { ComputedRef } from "vue";

import { createContext } from "../../utils/create-context";

export interface SheetContext {
  /** The slot set, with the root's placement and the backdrop's variant merged in. */
  slots: ComputedRef<ReturnType<typeof sheetVariants>>;
  state: OverlayTriggerState;
  /** The id the dialog carries, which the trigger's `aria-controls` points at. */
  dialogId: ComputedRef<string>;
  /** The trigger's id, which names the dialog when nothing inside it does. */
  labelledBy: ComputedRef<string>;
  placement: ComputedRef<SheetPlacement>;
  isDismissable: ComputedRef<boolean>;
  isDetached: ComputedRef<boolean>;
  /** The resting places short of full size; empty for a sheet that only rests fully revealed. */
  snapPoints: ComputedRef<SheetSnapPoint[]>;
}

/**
 * Strict, and keyed to this component alone, so a sheet opened from inside a modal or a drawer
 * reads its own state rather than theirs.
 */
export const [useSheetContext, provideSheetContext] = createContext<SheetContext>({
  name: "SheetContext",
});

/**
 * What the overlay offers the stage, the panel and the dialog inside it.
 *
 * The overlay owns the machinery — the open and close scrolls, the observer that notices the sheet
 * has been swiped away, the place in the stack — while the panel is the element the modal behaviour
 * acts on, so it reports itself up through here.
 */
export interface SheetOverlayContext {
  registerContentElement: (element: HTMLElement | null) => void;
  /** Scrolling in. The dialog waits for it to finish before taking focus. */
  isEntering: ComputedRef<boolean>;
  /** Scrolling out, or held in the document by a caller. */
  isExiting: ComputedRef<boolean>;
  /** Resting fully revealed, which is when the body may scroll its own content. */
  isExpanded: ComputedRef<boolean>;
  swipe: ComputedRef<SheetSwipeConfig>;
  /** This sheet's place in the stack of open sheets, which names its view timeline. */
  stackIndex: ComputedRef<number>;
  /** The sheets open above this one, oldest first. */
  descendants: ComputedRef<SheetStackEntry[]>;
  /** Escape, bound on the panel so a key pressed inside the dialog reaches it. */
  onKeydown: (event: KeyboardEvent) => void;
  close: () => void;
}

/** Loose: a panel outside a backdrop renders, it simply has no machinery behind it. */
export const [useSheetOverlayContext, provideSheetOverlayContext] =
  createContext<SheetOverlayContext | null>({
    defaultValue: null,
    name: "SheetOverlayContext",
    strict: false,
  });
