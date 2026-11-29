import type { StoryMeta } from "../../utils/story-meta";
import type { StoryObj } from "@storybook/vue3-vite";

import { I18nProvider } from "../i18n-provider";
import { Label } from "../label";

import {
  Slider,
  SliderFill,
  SliderMark,
  SliderMarks,
  SliderOutput,
  SliderSteps,
  SliderThumb,
  SliderTrack,
} from "./index";

// Registered part by part: a story template is compiled at runtime, with no binding metadata
// to resolve `SliderTrack` through, so dot notation cannot be used here.
const components = {
  I18nProvider,
  Label,
  Slider,
  SliderFill,
  SliderMark,
  SliderMarks,
  SliderOutput,
  SliderSteps,
  SliderThumb,
  SliderTrack,
};

const meta: StoryMeta = {
  argTypes: {
    isDisabled: {
      control: { type: "boolean" },
    },
    orientation: {
      control: { type: "select" },
      options: ["horizontal", "vertical"],
    },
  },
  component: Slider,
  decorators: [() => ({ template: '<div class="w-96 p-8"><story /></div>' })],
  parameters: {
    layout: "centered",
  },
  title: "Components/Controls/Slider",
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <Slider :default-value="30" :is-disabled="args.isDisabled" :orientation="args.orientation">
        <Label>Volume</Label>
        <SliderOutput />
        <SliderTrack>
          <SliderFill />
          <SliderThumb />
        </SliderTrack>
      </Slider>
    `,
  }),
};

export const Vertical: Story = {
  decorators: [() => ({ template: '<div class="h-96 p-8"><story /></div>' })],
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <Slider :default-value="30" :is-disabled="args.isDisabled" orientation="vertical">
        <Label>Volume</Label>
        <SliderOutput />
        <SliderTrack>
          <SliderFill />
          <SliderThumb />
        </SliderTrack>
      </Slider>
    `,
  }),
};

export const Disabled: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <Slider is-disabled :default-value="30" :orientation="args.orientation">
        <Label>Volume</Label>
        <SliderOutput />
        <SliderTrack>
          <SliderFill />
          <SliderThumb />
        </SliderTrack>
      </Slider>
    `,
  }),
};

export const Range: Story = {
  render: (args) => ({
    components,
    setup: () => ({
      args,
      formatOptions: { currency: "USD", style: "currency" } as Intl.NumberFormatOptions,
    }),
    template: `
      <Slider
        :default-value="[100, 500]"
        :format-options="formatOptions"
        :is-disabled="args.isDisabled"
        :max-value="1000"
        :min-value="0"
        :orientation="args.orientation"
        :step="50"
      >
        <Label>Price Range</Label>
        <SliderOutput />
        <SliderTrack v-slot="{values}">
          <SliderFill />
          <SliderThumb v-for="(_, index) in values" :key="index" :index="index" />
        </SliderTrack>
      </Slider>
    `,
  }),
};

/**
 * Under a right-to-left locale a horizontal slider runs from the right: the minimum is at the
 * right end, the fill grows leftwards, and the left arrow raises the value.
 */
export const RightToLeft: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <I18nProvider locale="ar-EG">
        <Slider :default-value="[20, 60]" :is-disabled="args.isDisabled">
          <Label>نطاق السعر</Label>
          <SliderOutput />
          <SliderTrack v-slot="{values}">
            <SliderFill />
            <SliderThumb v-for="(_, index) in values" :key="index" :index="index" />
          </SliderTrack>
        </Slider>
      </I18nProvider>
    `,
  }),
};

/**
 * `SliderSteps` inside the track draws a dot at every step; `SliderMarks` after it holds a label
 * at each `SliderMark`. Both brighten as the range reaches them.
 */
export const StepsAndMarks: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args, marks: [0, 25, 50, 75, 100] }),
    template: `
      <Slider
        :default-value="[25, 75]"
        :is-disabled="args.isDisabled"
        :orientation="args.orientation"
        :step="5"
        :class="args.orientation === 'vertical' ? 'h-64' : undefined"
      >
        <Label>Range</Label>
        <SliderOutput />
        <SliderTrack v-slot="{values}">
          <SliderFill />
          <SliderSteps />
          <SliderThumb v-for="(_, index) in values" :key="index" :index="index" />
        </SliderTrack>
        <SliderMarks>
          <SliderMark v-for="mark in marks" :key="mark" :value="mark" />
        </SliderMarks>
      </Slider>
    `,
  }),
};

export const StepsAndMarksVertical: Story = {
  ...StepsAndMarks,
  args: { orientation: "vertical" },
};

/** Marks take their own content, and a right-to-left slider counts them from the right. */
export const MarksRightToLeft: Story = {
  render: (args) => ({
    components,
    setup: () => ({ args }),
    template: `
      <I18nProvider locale="ar-EG">
        <Slider :default-value="40" :is-disabled="args.isDisabled" :step="20">
          <Label>السطوع</Label>
          <SliderOutput />
          <SliderTrack>
            <SliderFill />
            <SliderSteps />
            <SliderThumb />
          </SliderTrack>
          <SliderMarks>
            <SliderMark :value="0">خافت</SliderMark>
            <SliderMark :value="100">ساطع</SliderMark>
          </SliderMarks>
        </Slider>
      </I18nProvider>
    `,
  }),
};
