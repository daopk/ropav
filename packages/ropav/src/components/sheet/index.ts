import SheetBackdrop from "./sheet-backdrop.vue";
import SheetBody from "./sheet-body.vue";
import SheetCloseTrigger from "./sheet-close-trigger.vue";
import SheetClose from "./sheet-close.vue";
import SheetContent from "./sheet-content.vue";
import SheetDialog from "./sheet-dialog.vue";
import SheetFooter from "./sheet-footer.vue";
import SheetHandle from "./sheet-handle.vue";
import SheetHeader from "./sheet-header.vue";
import SheetHeading from "./sheet-heading.vue";
import SheetNestedRoot from "./sheet-nested-root.vue";
import SheetRoot from "./sheet-root.vue";
import SheetTrigger from "./sheet-trigger.vue";

/* -------------------------------------------------------------------------------------------------
 * Named Components
 * -----------------------------------------------------------------------------------------------*/
export {
  SheetBackdrop,
  SheetBody,
  SheetClose,
  SheetCloseTrigger,
  SheetContent,
  SheetDialog,
  SheetFooter,
  SheetHandle,
  SheetHeader,
  SheetHeading,
  SheetNestedRoot,
  SheetRoot as Sheet,
  SheetTrigger,
};

export type {
  SheetBackdropProps,
  SheetBodyProps,
  SheetCloseTriggerProps,
  SheetContentProps,
  SheetDialogProps,
  SheetDialogSlotProps,
  SheetFooterProps,
  SheetHandleProps,
  SheetHeaderProps,
  SheetHeadingProps,
  SheetPlacement,
  SheetSnapPoint,
  SheetRootEmits as SheetEmits,
  SheetRootProps as SheetNestedRootProps,
  SheetRootProps as SheetProps,
  SheetTriggerProps,
} from "./sheet.types";

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/
export { useSheetContext, useSheetOverlayContext } from "./sheet.context";

export type { SheetContext, SheetOverlayContext } from "./sheet.context";

// Named by `SheetOverlayContext`, which is public, so they are public with it.
export type { SheetStackEntry, SheetSwipeConfig } from "./sheet-stage";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { sheetVariants } from "@ropav/styles";

export type { SheetVariants } from "@ropav/styles";
