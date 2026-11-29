import type { SliderState } from "../../composables/use-slider-state";
import type { Booleanish } from "../../utils/assertion";
import type { CSSProperties } from "vue";

import { dataAttr } from "../../utils/assertion";

/**
 * Where a value sits along the track, and whether the range covers it, as a step dot or a mark
 * label needs them.
 *
 * Positioned by inline style for the same reason the fill is: the place is a measurement. It is
 * counted from the edge the slider starts at — the bottom when vertical, the right in a
 * right-to-left layout — so a dot and a label land under the thumb at that value.
 */
export const getSliderIndicatorProps = (
  state: SliderState,
  value: number,
  direction: "ltr" | "rtl",
): {
  "data-disabled": Booleanish | undefined;
  "data-filled": Booleanish | undefined;
  "data-value": number;
  style: CSSProperties;
} => {
  const values = state.values.value;
  const minValue = state.getThumbMinValue(0);
  const maxValue = state.getThumbMaxValue(values.length - 1);
  const [start, end] = getSliderFilledRange(state);

  return {
    "data-disabled": dataAttr(state.isDisabled.value),
    "data-filled": dataAttr(value >= start && value <= end),
    "data-value": value,
    style: getSliderIndicatorStyle(state, value, direction, minValue === maxValue),
  };
};

/** The values the range covers: from the first thumb, or the minimum for a single one, to the last. */
export const getSliderFilledRange = (state: SliderState): [start: number, end: number] => {
  const values = state.values.value;

  return [values.length > 1 ? values[0]! : state.getThumbMinValue(0), values[values.length - 1]!];
};

/**
 * Where a value sits along the track, from the edge the slider starts at. It reads the slider's
 * bounds and orientation, never its thumbs, so a caller that keeps it apart from the range is not
 * rebuilt as the thumbs move. `isFlat` is a range with nowhere to go, which puts every value at 0.
 */
export const getSliderIndicatorStyle = (
  state: SliderState,
  value: number,
  direction: "ltr" | "rtl",
  isFlat: boolean,
): CSSProperties => {
  const percent = isFlat ? 0 : state.getValuePercent(value);
  const edge =
    state.orientation.value === "vertical" ? "bottom" : direction === "rtl" ? "right" : "left";

  return { [edge]: `${percent * 100}%` };
};
