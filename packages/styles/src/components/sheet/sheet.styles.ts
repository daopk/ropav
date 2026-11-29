import type { VariantProps } from "../../tv";

import { tv } from "../../tv";

export const sheetVariants = tv({
  defaultVariants: {
    placement: "bottom",
    variant: "opaque",
  },
  slots: {
    backdrop: "rp-sheet__backdrop",
    body: "rp-sheet__body",
    closeTrigger: "rp-sheet__close-trigger",
    content: "rp-sheet__content",
    dialog: "rp-sheet__dialog",
    footer: "rp-sheet__footer",
    handle: "rp-sheet__handle",
    handleBar: "rp-sheet__handle-bar",
    header: "rp-sheet__header",
    heading: "rp-sheet__heading",
    overlay: "rp-sheet__overlay",
    scroller: "rp-sheet__scroller",
    stage: "rp-sheet__stage",
    trigger: "rp-sheet__trigger",
  },
  variants: {
    placement: {
      bottom: {
        content: "rp-sheet__content--bottom",
        dialog: "rp-sheet__dialog--bottom",
      },
      left: {
        content: "rp-sheet__content--left",
        dialog: "rp-sheet__dialog--left",
      },
      right: {
        content: "rp-sheet__content--right",
        dialog: "rp-sheet__dialog--right",
      },
      top: {
        content: "rp-sheet__content--top",
        dialog: "rp-sheet__dialog--top",
      },
    },
    variant: {
      blur: {
        backdrop: "rp-sheet__backdrop--blur",
      },
      opaque: {
        backdrop: "rp-sheet__backdrop--opaque",
      },
      transparent: {
        backdrop: "rp-sheet__backdrop--transparent",
      },
    },
  },
});

export type SheetVariants = VariantProps<typeof sheetVariants>;
