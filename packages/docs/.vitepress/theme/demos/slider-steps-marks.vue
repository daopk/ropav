<script setup lang="ts">
import {
  Label,
  Slider,
  SliderFill,
  SliderMark,
  SliderMarks,
  SliderOutput,
  SliderSteps,
  SliderThumb,
  SliderTrack,
} from "ropav";
</script>

<template>
  <div class="stack">
    <Slider :default-value="[25, 75]" :step="5">
      <Label>Range</Label>
      <SliderOutput />
      <SliderTrack v-slot="{ values }">
        <SliderFill />
        <SliderSteps />
        <SliderThumb v-for="(_, index) in values" :key="index" :index="index" />
      </SliderTrack>
      <SliderMarks>
        <SliderMark v-for="mark in [0, 25, 50, 75, 100]" :key="mark" :value="mark" />
      </SliderMarks>
    </Slider>

    <Slider :default-value="2" :max-value="4" :step="1">
      <Label>Detail</Label>
      <SliderTrack>
        <SliderFill />
        <SliderSteps />
        <SliderThumb />
      </SliderTrack>
      <SliderMarks>
        <SliderMark :value="0">Low</SliderMark>
        <SliderMark :value="4">High</SliderMark>
      </SliderMarks>
    </Slider>
  </div>
</template>

<style scoped>
.stack {
  display: flex;
  width: calc(var(--rp-spacing) * 64);
  flex-direction: column;
  gap: calc(var(--rp-spacing) * 6);
}
</style>
