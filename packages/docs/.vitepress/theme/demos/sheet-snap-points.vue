<script setup lang="ts">
import {
  Button,
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetContent,
  SheetDialog,
  SheetHandle,
  SheetHeader,
  SheetHeading,
} from "ropav";

const stops = Array.from({ length: 16 }, (_, index) => `Stop ${index + 1}`);
</script>

<template>
  <Sheet :snap-points="[148, 355]">
    <Button variant="secondary">Route</Button>

    <SheetBackdrop>
      <SheetContent>
        <SheetDialog>
          <SheetHandle />
          <SheetHeader>
            <SheetHeading>Route</SheetHeading>
          </SheetHeader>
          <SheetBody>
            <p class="note">
              Opens with 148px showing and rests again at 355px. Drawn out past that, it shows all
              of itself, the page dims, and the list scrolls.
            </p>
            <p v-for="stop in stops" :key="stop" class="stop">{{ stop }}</p>
          </SheetBody>
        </SheetDialog>
      </SheetContent>
    </SheetBackdrop>
  </Sheet>
</template>

<style scoped>
.note {
  color: var(--rp-muted);
  font-size: var(--rp-text-sm);
  line-height: var(--rp-text-sm--line-height);
}

.stop {
  padding-block: calc(var(--rp-spacing) * 2);
  font-size: var(--rp-text-sm);
}
</style>
