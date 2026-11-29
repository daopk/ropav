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
  SheetNestedRoot,
} from "ropav";
</script>

<template>
  <Sheet>
    <Button variant="secondary">Settings</Button>

    <SheetBackdrop>
      <SheetContent>
        <SheetDialog class="tall">
          <SheetHandle />
          <SheetHeader>
            <SheetHeading>Settings</SheetHeading>
          </SheetHeader>
          <SheetBody>
            <p class="note">Open another sheet from here: this one steps back behind it.</p>
            <SheetNestedRoot>
              <Button variant="secondary">Notifications</Button>

              <SheetBackdrop>
                <SheetContent>
                  <SheetDialog class="short">
                    <SheetHandle />
                    <SheetHeader>
                      <SheetHeading>Notifications</SheetHeading>
                    </SheetHeader>
                    <SheetBody>
                      <p class="note">Swipe this one away to step back to settings.</p>
                    </SheetBody>
                    <SheetFooter>
                      <SheetClose><Button>Done</Button></SheetClose>
                    </SheetFooter>
                  </SheetDialog>
                </SheetContent>
              </SheetBackdrop>
            </SheetNestedRoot>
          </SheetBody>
        </SheetDialog>
      </SheetContent>
    </SheetBackdrop>
  </Sheet>
</template>

<style scoped>
.tall {
  height: 420px;
}

.short {
  height: 320px;
}

.note {
  margin-block-end: calc(var(--rp-spacing) * 4);
  color: var(--rp-muted);
  font-size: var(--rp-text-sm);
  line-height: var(--rp-text-sm--line-height);
}
</style>
