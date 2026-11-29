<script setup lang="ts" vapor>
import { Button } from "@/components/button";
import {
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDialog,
  SheetHandle,
  SheetHeader,
  SheetHeading,
  SheetNestedRoot,
  SheetTrigger,
} from "@/components/sheet";

const props = withDefaults(defineProps<{ variant?: "opaque" | "blur" | "transparent" }>(), {
  variant: undefined,
});
</script>

<template>
  <Sheet>
    <SheetTrigger>Open parent</SheetTrigger>
    <SheetBackdrop :variant="props.variant">
      <SheetContent>
        <SheetDialog data-testid="parent-dialog">
          <SheetHandle />
          <SheetHeader><SheetHeading>Parent</SheetHeading></SheetHeader>
          <SheetBody>
            <div style="height: 320px">
              <SheetNestedRoot>
                <SheetTrigger>Open child</SheetTrigger>
                <SheetBackdrop :variant="props.variant">
                  <SheetContent>
                    <SheetDialog data-testid="child-dialog">
                      <SheetHandle />
                      <SheetHeader><SheetHeading>Child</SheetHeading></SheetHeader>
                      <SheetBody>
                        <div style="height: 240px">
                          <SheetNestedRoot>
                            <SheetTrigger>Open grandchild</SheetTrigger>
                            <SheetBackdrop :variant="props.variant">
                              <SheetContent>
                                <SheetDialog data-testid="grandchild-dialog">
                                  <SheetHeader>
                                    <SheetHeading>Grandchild</SheetHeading>
                                  </SheetHeader>
                                  <SheetBody>
                                    <SheetClose><Button>Done</Button></SheetClose>
                                  </SheetBody>
                                </SheetDialog>
                              </SheetContent>
                            </SheetBackdrop>
                          </SheetNestedRoot>
                          <SheetClose><Button>Close child</Button></SheetClose>
                        </div>
                      </SheetBody>
                    </SheetDialog>
                  </SheetContent>
                </SheetBackdrop>
              </SheetNestedRoot>
            </div>
          </SheetBody>
        </SheetDialog>
      </SheetContent>
    </SheetBackdrop>
  </Sheet>
</template>
