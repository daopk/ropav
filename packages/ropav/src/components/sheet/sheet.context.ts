import type { OverlayTriggerState } from "../../composables/use-overlay-trigger-state";
import type { SheetPlacement } from "./sheet.types";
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
}

/**
 * Strict, and keyed to this component alone, so a sheet opened from inside a modal or a drawer
 * reads its own state rather than theirs.
 */
export const [useSheetContext, provideSheetContext] = createContext<SheetContext>({
  name: "SheetContext",
});

/**
 * What the backdrop offers the panel inside it.
 *
 * The backdrop owns the machinery, but the panel is the element it acts on — the dismiss
 * boundary, the subtree left visible to assistive technology, the focus scope — so the panel
 * reports itself up through here.
 */
export interface SheetOverlayContext {
  registerContentElement: (element: HTMLElement | null) => void;
  isContentEntering: ComputedRef<boolean>;
  isExiting: ComputedRef<boolean>;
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
