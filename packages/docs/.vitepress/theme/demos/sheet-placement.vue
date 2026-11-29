<script setup lang="ts">
import {
  Button,
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDialog,
  SheetFooter,
  SheetHandle,
  SheetHeader,
  SheetHeading,
} from "ropav";

const placements = ["bottom", "right"] as const;
</script>

<template>
  <Sheet v-for="placement in placements" :key="placement" :placement="placement">
    <Button class="side" variant="secondary">{{ placement }}</Button>

    <SheetBackdrop>
      <SheetContent>
        <SheetDialog>
          <SheetHandle v-if="placement === 'bottom'" />
          <SheetHeader>
            <SheetHeading>Share</SheetHeading>
          </SheetHeader>
          <SheetBody>
            <p class="note">
              Swipe it back the way it came, drag the handle with a mouse, press beside it, or press
              Escape.
            </p>
          </SheetBody>
          <SheetFooter>
            <SheetClose><Button variant="tertiary">Cancel</Button></SheetClose>
            <SheetClose><Button>Copy link</Button></SheetClose>
          </SheetFooter>
        </SheetDialog>
      </SheetContent>
    </SheetBackdrop>
  </Sheet>
</template>

<style scoped>
.side {
  text-transform: capitalize;
}

.note {
  color: var(--rp-muted);
  font-size: var(--rp-text-sm);
  line-height: var(--rp-text-sm--line-height);
}
</style>
