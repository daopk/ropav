import type { VariantProps } from "../../tv";

import { tv } from "../../tv";

export const toggleButtonVariants = tv({
  base: "rp-toggle-button",
  defaultVariants: {
    fullWidth: false,
    isIconOnly: false,
    size: "md",
    variant: "default",
  },
  variants: {
    fullWidth: {
      false: "",
      true: "rp-toggle-button--full-width",
    },
    isIconOnly: {
      true: "rp-toggle-button--icon-only",
    },
    size: {
      lg: "rp-toggle-button--lg",
      md: "rp-toggle-button--md",
      sm: "rp-toggle-button--sm",
      xs: "rp-toggle-button--xs",
    },
    variant: {
      default: "rp-toggle-button--default",
      ghost: "rp-toggle-button--ghost",
    },
  },
});

export type ToggleButtonVariants = VariantProps<typeof toggleButtonVariants>;
