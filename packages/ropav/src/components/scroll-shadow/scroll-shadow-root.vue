<script setup lang="ts" vapor>
import type { ScrollShadowRootProps } from "./scroll-shadow.types";

import { scrollShadowVariants } from "@ropav/styles";
import { computed, shallowRef, watch } from "vue";

import { focusableIn } from "../../utils/focus";

import { clearScrollShadowVisibility, useScrollShadow } from "./use-scroll-shadow";

const props = withDefaults(defineProps<ScrollShadowRootProps>(), {
  hideScrollBar: false,
  isEnabled: true,
  offset: 0,
  orientation: "vertical",
  size: 40,
  variant: "fade",
  visibility: "auto",
});

defineSlots<{ default?: () => unknown }>();

const element = shallowRef<HTMLElement | null>(null);

// A region that scrolls has to be reachable by keyboard. When nothing inside can take focus, the
// container itself is the only place that tab stop can go.
const needsTabStop = shallowRef(false);

watch(
  element,
  (host) => {
    needsTabStop.value = Boolean(host) && focusableIn(host as HTMLElement).length === 0;
  },
  { flush: "post" },
);

const styles = computed(() =>
  scrollShadowVariants({
    hideScrollBar: props.hideScrollBar,
    orientation: props.orientation,
    variant: props.variant,
  }).base({ class: props.class }),
);

const style = computed(() => [
  { "--scroll-shadow-offset": `${props.offset}px`, "--scroll-shadow-size": `${props.size}px` },
  props.style,
]);

/**
 * Where scroll timelines exist, automatic mode takes its fade from the scroll position in CSS, so
 * it is right on the first paint. Controlled and disabled modes stay on the attributes, as the
 * hook does for the same props.
 */
const mode = computed(() => (props.isEnabled && props.visibility === "auto" ? "auto" : "manual"));

watch(
  [element, () => props.visibility, () => props.orientation],
  ([current, visibility, orientation]) => {
    if (!current || visibility === "auto") return;

    clearScrollShadowVisibility(current);

    if (visibility === "both") {
      current.dataset[orientation === "vertical" ? "topBottomScroll" : "leftRightScroll"] = "true";
    } else if (visibility !== "none") {
      current.dataset[`${visibility}Scroll`] = "true";
    }
  },
  { flush: "post", immediate: true },
);

const { checkOverflow } = useScrollShadow({
  container: element,
  isEnabled: () => props.isEnabled,
  offset: () => props.offset,
  onVisibilityChange: (visibility) => props.onVisibilityChange?.(visibility),
  orientation: () => props.orientation,
  visibility: () => props.visibility,
});

defineExpose({ checkOverflow, element });
</script>

<template>
  <div
    ref="element"
    :class="styles"
    :data-orientation="props.orientation"
    :data-scroll-shadow-mode="mode"
    :data-scroll-shadow-size="props.size"
    data-slot="scroll-shadow"
    :style="style"
    :tabindex="needsTabStop ? 0 : undefined"
  >
    <slot />
  </div>
</template>
