<script setup lang="ts" vapor>
import type { SheetContentProps } from "./sheet.types";

import { computed, shallowRef } from "vue";

import { dataAttr } from "../../utils/assertion";
import { OverlayDismissButton } from "../overlay";

import { useSheetContext, useSheetOverlayContext } from "./sheet.context";

const props = defineProps<SheetContentProps>();

defineSlots<{ default?: () => unknown }>();

const { isDetached, isDismissable, placement, slots } = useSheetContext();
const overlay = useSheetOverlayContext();

const element = shallowRef<HTMLElement | null>(null);

const styles = computed(() => slots.value.content({ class: props.class }));

/**
 * Reported upward rather than measured from above.
 *
 * The panel is what the backdrop's machinery acts on — the dismiss boundary, the subtree left
 * visible to assistive technology, the focus scope — and the backdrop cannot reach into its own
 * slot content to find it. It also carries the slide, so the backdrop waits on its transition.
 */
const setElement = (next: unknown) => {
  element.value = (next as HTMLElement | null) ?? null;
  overlay?.registerContentElement(element.value);
};

const onKeydown = (event: KeyboardEvent) => overlay?.onKeydown(event);
</script>

<template>
  <div :class="slots.stage()" :data-placement="placement" data-slot="sheet-stage">
    <div
      :ref="setElement"
      :class="styles"
      :data-detached="dataAttr(isDetached)"
      :data-entering="dataAttr(overlay?.isContentEntering.value)"
      :data-exiting="dataAttr(overlay?.isExiting.value)"
      :data-placement="placement"
      data-slot="sheet-content"
      @keydown="onKeydown"
    >
      <OverlayDismissButton v-if="isDismissable && overlay" :close="overlay.close" />
      <slot />
    </div>
  </div>
</template>
