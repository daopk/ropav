import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { shallowRef } from "vue";

import { Button } from "../button";
import { Input } from "../input";
import { Label } from "../label";
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalContainer,
  ModalDialog,
  ModalHeader,
  ModalHeading,
} from "../modal";
import { TextField } from "../textfield";

import SheetBackdrop from "./sheet-backdrop.vue";
import SheetBody from "./sheet-body.vue";
import SheetCloseTrigger from "./sheet-close-trigger.vue";
import SheetClose from "./sheet-close.vue";
import SheetContent from "./sheet-content.vue";
import SheetDialog from "./sheet-dialog.vue";
import SheetFooter from "./sheet-footer.vue";
import SheetHandle from "./sheet-handle.vue";
import SheetHeader from "./sheet-header.vue";
import SheetHeading from "./sheet-heading.vue";
import SheetNestedRoot from "./sheet-nested-root.vue";
import SheetRoot from "./sheet-root.vue";

// Registered under flat names: a story template is compiled at runtime with no binding metadata, so
// a dotted tag would be looked up as a component literally named "SheetDialog".
const components = {
  Button,
  Input,
  Label,
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalContainer,
  ModalDialog,
  ModalHeader,
  ModalHeading,
  Sheet: SheetRoot,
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
  SheetNestedRoot,
  TextField,
};

const meta = {
  parameters: { layout: "centered" },
  title: "Components/Overlays/Sheet",
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

const body = `
  <SheetBackdrop>
    <SheetContent>
      <SheetDialog>
        <SheetHandle />
        <SheetCloseTrigger />
        <SheetHeader>
          <SheetHeading>Sheet title</SheetHeading>
        </SheetHeader>
        <SheetBody>
          <p class="text-sm text-[var(--rp-muted)]">
            A panel from the edge of the screen. Swipe it back the way it came, drag the handle,
            press beside it, or press Escape.
          </p>
        </SheetBody>
        <SheetFooter>
          <SheetClose><Button variant="secondary">Cancel</Button></SheetClose>
          <SheetClose><Button>Confirm</Button></SheetClose>
        </SheetFooter>
      </SheetDialog>
    </SheetContent>
  </SheetBackdrop>
`;

export const Default: Story = {
  render: () => ({
    components,
    template: `
      <Sheet>
        <Button variant="secondary">Open sheet</Button>
        ${body}
      </Sheet>
    `,
  }),
};

/** `placement` on the root picks the physical edge the sheet comes from, and is swiped back to. */
export const Placements: Story = {
  render: () => ({
    components,
    setup: () => ({ placements: ["bottom", "top", "left", "right"] }),
    template: `
      <div class="flex flex-wrap gap-3">
        <Sheet v-for="placement in placements" :key="placement" :placement="placement">
          <Button variant="secondary">{{ placement }}</Button>
          <SheetBackdrop>
            <SheetContent>
              <SheetDialog>
                <SheetHandle v-if="placement === 'bottom'" />
                <SheetCloseTrigger />
                <SheetHeader>
                  <SheetHeading>From the {{ placement }}</SheetHeading>
                </SheetHeader>
                <SheetBody>
                  <p class="text-sm text-[var(--rp-muted)]">
                    This sheet comes from the {{ placement }} edge of the screen.
                  </p>
                </SheetBody>
                <SheetFooter>
                  <SheetClose><Button>Done</Button></SheetClose>
                </SheetFooter>
              </SheetDialog>
            </SheetContent>
          </SheetBackdrop>
        </Sheet>
      </div>
    `,
  }),
};

/** `is-detached` holds the sheet off the edges of the screen, rounded all round. */
export const Detached: Story = {
  render: () => ({
    components,
    template: `
      <Sheet is-detached>
        <Button variant="secondary">Open detached sheet</Button>
        ${body}
      </Sheet>
    `,
  }),
};

export const BackdropVariants: Story = {
  render: () => ({
    components,
    setup: () => ({ variants: ["opaque", "blur", "transparent"] }),
    template: `
      <div class="flex flex-wrap gap-3">
        <Sheet v-for="variant in variants" :key="variant">
          <Button variant="secondary">{{ variant }}</Button>
          <SheetBackdrop :variant="variant">
            <SheetContent>
              <SheetDialog>
                <SheetHeader><SheetHeading>{{ variant }} backdrop</SheetHeading></SheetHeader>
                <SheetBody><p class="text-sm">The page behind is {{ variant }}.</p></SheetBody>
                <SheetFooter><SheetClose><Button>Done</Button></SheetClose></SheetFooter>
              </SheetDialog>
            </SheetContent>
          </SheetBackdrop>
        </Sheet>
      </div>
    `,
  }),
};

/**
 * `:is-dismissable="false"`: no press outside, no Escape, and no swiping it away — only the controls
 * inside close it. It still gives a little under a swipe, and springs back.
 */
export const NonDismissable: Story = {
  render: () => ({
    components,
    template: `
      <Sheet :is-dismissable="false">
        <Button variant="secondary">Open sheet</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog>
              <SheetHeader><SheetHeading>Finish first</SheetHeading></SheetHeader>
              <SheetBody><p class="text-sm">Pressing outside or Escape does nothing here.</p></SheetBody>
              <SheetFooter><SheetClose><Button>Done</Button></SheetClose></SheetFooter>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

export const ScrollableContent: Story = {
  render: () => ({
    components,
    setup: () => ({ rows: Array.from({ length: 40 }, (_, index) => index + 1) }),
    template: `
      <Sheet>
        <Button variant="secondary">Open long sheet</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog>
              <SheetHandle />
              <SheetHeader><SheetHeading>Terms</SheetHeading></SheetHeader>
              <SheetBody>
                <p v-for="row in rows" :key="row" class="py-2 text-sm">Paragraph {{ row }}</p>
              </SheetBody>
              <SheetFooter><SheetClose><Button>Accept</Button></SheetClose></SheetFooter>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

/**
 * `snapPoints` are places the sheet rests short of its full size, each the length of sheet left
 * showing, smallest first: pixels, or any CSS length, a percentage being of the sheet. It opens at
 * the first, and swiped past the last it reveals all of itself. The page stays clear until then,
 * and the body only scrolls its content once the sheet is fully out.
 */
export const SnapPoints: Story = {
  render: () => ({
    components,
    setup: () => ({ rows: Array.from({ length: 24 }, (_, index) => index + 1) }),
    template: `
      <Sheet :snap-points="[148, 355]">
        <Button variant="secondary">Open at 148px</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog>
              <SheetHandle />
              <SheetHeader><SheetHeading>Snap points</SheetHeading></SheetHeader>
              <SheetBody>
                <p class="text-sm text-[var(--rp-muted)]">
                  This sheet opens with 148px showing and rests again at 355px. Drawn out past that,
                  it shows all of itself and the page behind dims.
                </p>
                <p v-for="row in rows" :key="row" class="py-2 text-sm">Row {{ row }}</p>
              </SheetBody>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

/** Any edge, and any CSS length: here a third and two thirds of the sheet, from each edge. */
export const SnapPointsPercentages: Story = {
  render: () => ({
    components,
    setup: () => ({ placements: ["bottom", "top", "left", "right"] }),
    template: `
      <div class="flex flex-wrap gap-3">
        <Sheet
          v-for="placement in placements"
          :key="placement"
          :placement="placement"
          :snap-points="['33%', '66%']"
        >
          <Button variant="secondary">{{ placement }}</Button>
          <SheetBackdrop>
            <SheetContent>
              <SheetDialog>
                <SheetHandle />
                <SheetHeader><SheetHeading>A third of the way</SheetHeading></SheetHeader>
                <SheetBody>
                  <p class="text-sm">Opens a third out, rests again at two thirds.</p>
                </SheetBody>
              </SheetDialog>
            </SheetContent>
          </SheetBackdrop>
        </Sheet>
      </div>
    `,
  }),
};

/**
 * A sheet that cannot be dismissed moves between its snap points but not below the smallest: it
 * stops there however far it is pulled.
 */
export const SnapPointsNonDismissable: Story = {
  render: () => ({
    components,
    setup: () => ({ rows: Array.from({ length: 12 }, (_, index) => index + 1) }),
    template: `
      <Sheet :is-dismissable="false" :snap-points="[120, 280]">
        <Button variant="secondary">Open sheet</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog>
              <SheetHandle />
              <SheetHeader><SheetHeading>Now playing</SheetHeading></SheetHeader>
              <SheetBody>
                <p class="text-sm">Pull it down: it stops at 120px. Pull it up: it rests at 280px.</p>
                <p v-for="row in rows" :key="row" class="py-2 text-sm">Track {{ row }}</p>
              </SheetBody>
              <SheetFooter><SheetClose><Button>Done</Button></SheetClose></SheetFooter>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

/**
 * `SheetNestedRoot` opens a sheet from inside another. The one below steps back into the screen as
 * the new one comes in, and forward again as it is swiped away; only the bottom sheet dims the page.
 * Escape and a press outside close the top sheet alone, and focus goes back inside the one below.
 */
export const Nested: Story = {
  render: () => ({
    components,
    template: `
      <Sheet>
        <Button variant="secondary">Open sheet</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog class="h-[480px]">
              <SheetHandle />
              <SheetHeader><SheetHeading>Settings</SheetHeading></SheetHeader>
              <SheetBody>
                <p class="mb-4 text-sm">Open another sheet from here: this one steps back behind it.</p>
                <SheetNestedRoot>
                  <Button variant="secondary">Open nested sheet</Button>
                  <SheetBackdrop>
                    <SheetContent>
                      <SheetDialog class="h-[380px]">
                        <SheetHandle />
                        <SheetHeader><SheetHeading>Notifications</SheetHeading></SheetHeader>
                        <SheetBody>
                          <p class="mb-4 text-sm">Swipe this one down to go back, or go one further.</p>
                          <SheetNestedRoot>
                            <Button variant="secondary">Open a third</Button>
                            <SheetBackdrop>
                              <SheetContent>
                                <SheetDialog class="h-[280px]">
                                  <SheetHandle />
                                  <SheetHeader><SheetHeading>Quiet hours</SheetHeading></SheetHeader>
                                  <SheetBody><p class="text-sm">Both sheets below have stepped back.</p></SheetBody>
                                  <SheetFooter><SheetClose><Button>Done</Button></SheetClose></SheetFooter>
                                </SheetDialog>
                              </SheetContent>
                            </SheetBackdrop>
                          </SheetNestedRoot>
                        </SheetBody>
                      </SheetDialog>
                    </SheetContent>
                  </SheetBackdrop>
                </SheetNestedRoot>
              </SheetBody>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

export const WithForm: Story = {
  render: () => ({
    components,
    template: `
      <Sheet>
        <Button variant="secondary">Edit profile</Button>
        <SheetBackdrop>
          <SheetContent>
            <SheetDialog>
              <SheetCloseTrigger />
              <SheetHeader><SheetHeading>Profile</SheetHeading></SheetHeader>
              <SheetBody>
                <div class="flex flex-col gap-4">
                  <TextField name="name"><Label>Name</Label><Input placeholder="Ada Lovelace" /></TextField>
                  <TextField name="email"><Label>Email</Label><Input placeholder="ada@example.com" /></TextField>
                </div>
              </SheetBody>
              <SheetFooter>
                <SheetClose><Button variant="secondary">Cancel</Button></SheetClose>
                <SheetClose><Button>Save</Button></SheetClose>
              </SheetFooter>
            </SheetDialog>
          </SheetContent>
        </SheetBackdrop>
      </Sheet>
    `,
  }),
};

export const Controlled: Story = {
  render: () => ({
    components,
    setup: () => ({ isOpen: shallowRef(false) }),
    template: `
      <div class="flex flex-col items-center gap-3">
        <Button variant="secondary" @click="isOpen = true">Open from outside</Button>
        <p class="text-sm">Open: {{ isOpen }}</p>
        <Sheet v-model:is-open="isOpen">
          ${body}
        </Sheet>
      </div>
    `,
  }),
};

/** A sheet opened from inside a modal lands above it. */
export const FromModal: Story = {
  render: () => ({
    components,
    template: `
      <Modal>
        <Button variant="secondary">Open modal</Button>
        <ModalBackdrop>
          <ModalContainer>
            <ModalDialog>
              <ModalHeader><ModalHeading>Modal</ModalHeading></ModalHeader>
              <ModalBody>
                <Sheet>
                  <Button>Open a sheet over it</Button>
                  ${body}
                </Sheet>
              </ModalBody>
            </ModalDialog>
          </ModalContainer>
        </ModalBackdrop>
      </Modal>
    `,
  }),
};
