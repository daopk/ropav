import type { VariantProps } from "../../tv";

import { tv } from "../../tv";

export const sliderVariants = tv({
  slots: {
    base: "rp-slider",
    fill: "rp-slider__fill",
    mark: "rp-slider__mark",
    marks: "rp-slider__marks",
    output: "rp-slider__output",
    step: "rp-slider__step",
    steps: "rp-slider__steps",
    thumb: "rp-slider__thumb",
    track: "rp-slider__track",
  },
});

export type SliderVariants = VariantProps<typeof sliderVariants>;
