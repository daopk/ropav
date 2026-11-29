import type { SheetPlacement, SheetSnapPoint } from "@/components/sheet";

export interface SheetFixtureProps {
  defaultOpen?: boolean;
  isOpen?: boolean;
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
