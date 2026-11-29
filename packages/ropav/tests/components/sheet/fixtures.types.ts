import type { SheetPlacement } from "@/components/sheet";

export interface SheetFixtureProps {
  defaultOpen?: boolean;
  isOpen?: boolean;
  isDismissable?: boolean;
  isDetached?: boolean;
  placement?: SheetPlacement;
  variant?: "opaque" | "blur" | "transparent";
  /** Opens the sheet from inside an open modal. */
  insideModal?: boolean;
  withHandle?: boolean;
  withoutHeading?: boolean;
}
