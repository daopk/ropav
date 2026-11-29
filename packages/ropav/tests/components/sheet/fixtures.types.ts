import type { SheetPlacement, SheetSnapPoint } from "@/components/sheet";
import type { OverlayTriggerState } from "@/composables/use-overlay-trigger-state";

export interface SheetFixtureProps {
  defaultOpen?: boolean;
  isOpen?: boolean;
  /** An open state held outside the sheet. */
  state?: OverlayTriggerState;
  isDismissable?: boolean;
  isDetached?: boolean;
  placement?: SheetPlacement;
  snapPoints?: SheetSnapPoint[];
  /** Gives the body more content than fits, so the sheet stands taller than its snap points. */
  withTallBody?: boolean;
  variant?: "opaque" | "blur" | "transparent";
  /** Opens the sheet from inside an open modal. */
  insideModal?: boolean;
  withHandle?: boolean;
  withoutHeading?: boolean;
}
