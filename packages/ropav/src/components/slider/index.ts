import SliderFill from "./slider-fill.vue";
import SliderMark from "./slider-mark.vue";
import SliderMarks from "./slider-marks.vue";
import SliderOutput from "./slider-output.vue";
import SliderRoot from "./slider-root.vue";
import SliderSteps from "./slider-steps.vue";
import SliderThumb from "./slider-thumb.vue";
import SliderTrack from "./slider-track.vue";

/* -------------------------------------------------------------------------------------------------
 * Named Components
 * -----------------------------------------------------------------------------------------------*/
export {
  SliderRoot as Slider,
  SliderOutput,
  SliderTrack,
  SliderFill,
  SliderThumb,
  SliderSteps,
  SliderMarks,
  SliderMark,
};

export type {
  SliderRootProps as SliderProps,
  SliderOutputProps,
  SliderTrackProps,
  SliderFillProps,
  SliderThumbProps,
  SliderStepsProps,
  SliderMarksProps,
  SliderMarkProps,
  SliderSlotProps,
  SliderTrackSlotProps,
  SliderThumbSlotProps,
  SliderValue,
} from "./slider.types";

/* -------------------------------------------------------------------------------------------------
 * Composables
 * -----------------------------------------------------------------------------------------------*/
export type { SliderOrientation } from "../../composables/use-slider-state";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { sliderVariants } from "@ropav/styles";

export type { SliderVariants } from "@ropav/styles";
