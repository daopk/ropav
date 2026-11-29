<script setup lang="ts" vapor>
import type { SheetFixtureProps } from "./fixtures.types";

import { Button } from "@/components/button";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalContainer,
  ModalDialog,
  ModalHeader,
  ModalHeading,
} from "@/components/modal";
import {
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetClose,
  SheetCloseTrigger,
  SheetContent,
  SheetDialog,
  SheetFooter,
  SheetHandle,
  SheetHeader,
  SheetHeading,
  SheetTrigger,
} from "@/components/sheet";

// Every three-state boolean declares an explicit `undefined` default: forwarding a `false` that Vue
// had cast would turn the sheet controlled, or read as a deliberate dismiss opt-out.
const props = withDefaults(defineProps<SheetFixtureProps>(), {
  defaultOpen: undefined,
  insideModal: undefined,
  isDetached: undefined,
  isDismissable: undefined,
  isOpen: undefined,
  placement: undefined,
  snapPoints: undefined,
  variant: undefined,
  withHandle: undefined,
  withTallBody: undefined,
  withoutHeading: undefined,
});

const emit = defineEmits<{ openChange: [isOpen: boolean] }>();
</script>

<template>
  <div>
    <button id="outside" type="button">Outside</button>
    <Modal :default-open="props.insideModal">
      <Button v-if="props.insideModal">Open modal</Button>
      <ModalBackdrop v-if="props.insideModal">
        <ModalContainer>
          <ModalDialog>
            <ModalHeader><ModalHeading>Modal heading</ModalHeading></ModalHeader>
            <ModalBody>
              <Sheet :placement="props.placement">
                <SheetTrigger>Open sheet</SheetTrigger>
                <SheetBackdrop>
                  <SheetContent>
                    <SheetDialog>
                      <SheetHeader><SheetHeading>Sheet over a modal</SheetHeading></SheetHeader>
                    </SheetDialog>
                  </SheetContent>
                </SheetBackdrop>
              </Sheet>
            </ModalBody>
          </ModalDialog>
        </ModalContainer>
      </ModalBackdrop>
    </Modal>
    <Sheet
      v-if="!props.insideModal"
      :default-open="props.defaultOpen"
      :is-detached="props.isDetached"
      :is-dismissable="props.isDismissable"
      :is-open="props.isOpen"
      :placement="props.placement"
      :snap-points="props.snapPoints"
      :state="props.state"
      @open-change="emit('openChange', $event)"
    >
      <SheetTrigger>Open sheet</SheetTrigger>
      <SheetBackdrop :variant="props.variant">
        <SheetContent>
          <SheetDialog>
            <SheetHandle v-if="props.withHandle" />
            <SheetCloseTrigger />
            <SheetHeader>
              <SheetHeading v-if="!props.withoutHeading">Sheet heading</SheetHeading>
            </SheetHeader>
            <SheetBody>
              <button data-testid="body-button" type="button">In the body</button>
              <div v-if="props.withTallBody" data-testid="tall" style="height: 1200px" />
            </SheetBody>
            <SheetFooter>
              <SheetClose><Button>Done</Button></SheetClose>
            </SheetFooter>
          </SheetDialog>
        </SheetContent>
      </SheetBackdrop>
    </Sheet>
  </div>
</template>
