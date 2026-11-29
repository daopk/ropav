import type { OverlayTriggerState } from "../../composables/use-overlay-trigger-state";
import type { SheetVariants } from "@ropav/styles";
import type { CSSProperties } from "vue";

/** The physical edge of the screen a sheet comes from. */
export type SheetPlacement = "top" | "bottom" | "left" | "right";

/**
 * How much of a sheet shows when it rests at a snap point: a number of pixels, or any CSS length,
 * where a percentage is of the sheet's own size.
 */
export type SheetSnapPoint = number | string;

export interface SheetRootProps {
  isOpen?: boolean;
  defaultOpen?: boolean;
  /** Disables the trigger. */
  isDisabled?: boolean;
  /**
   * An open state held outside the sheet, for a caller driving several overlays from one place.
   *
   * Equivalent to passing `isOpen` and listening to `openChange`, and takes precedence over both.
   */
  state?: OverlayTriggerState;
  /** The physical edge of the screen the sheet comes from. @default "bottom" */
  placement?: SheetPlacement;
  /** Whether a press outside the sheet or Escape closes it. @default true */
  isDismissable?: boolean;
  /** Holds the sheet off the edges of the screen, rounded all round. @default false */
  isDetached?: boolean;
  /**
   * Places the sheet can rest short of its full size, each the length of sheet left showing, listed
   * smallest first. It opens at the first; drawn out past the last, it reveals all of itself, which
   * needs no point of its own. The page behind stays clear until the sheet is past the last point.
   */
  snapPoints?: SheetSnapPoint[];
}

export interface SheetRootEmits {
  openChange: [isOpen: boolean];
  "update:isOpen": [isOpen: boolean];
}

export interface SheetTriggerProps {
  class?: string;
  isDisabled?: boolean;
}

export interface SheetBackdropProps {
  class?: string;
  /** How the page behind the sheet is treated. @default "opaque" */
  variant?: SheetVariants["variant"];
  /** Filters which outside elements dismiss the sheet. */
  shouldCloseOnInteractOutside?: (element: Element) => boolean;
  /** Where the sheet is rendered. @default document.body */
  portalContainer?: string | HTMLElement;
  /**
   * Inline style for the overlay.
   *
   * Declared rather than left to fallthrough because the viewport custom properties are merged
   * over it: the stylesheet sizes the sheet from them.
   */
  style?: CSSProperties | string;
  /** Forces the entry state, for a caller driving the animation itself. */
  isEntering?: boolean;
  /** Forces the exit state, and keeps the sheet in the document until it is cleared. */
  isExiting?: boolean;
}

export interface SheetContentProps {
  class?: string;
}

export interface SheetDialogProps {
  class?: string;
  /** The dialog's role; `alertdialog` for a sheet that interrupts. @default "dialog" */
  role?: "dialog" | "alertdialog";
}

export interface SheetDialogSlotProps {
  /** Closes the sheet, for a control inside it that is not a `SheetClose`. */
  close: () => void;
}

export interface SheetHeaderProps {
  class?: string;
}

export interface SheetHeadingProps {
  class?: string;
  /** Heading level. @default 2 */
  level?: number;
}

export interface SheetBodyProps {
  class?: string;
}

export interface SheetFooterProps {
  class?: string;
}

export interface SheetHandleProps {
  class?: string;
}

export interface SheetCloseTriggerProps {
  class?: string;
  isDisabled?: boolean;
}
