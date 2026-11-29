import { renderVapor } from "@ropav/testing/helpers/vue";
import { describe, expect, it } from "vitest";

import Fixture from "./fixtures.vue";

/** The OS preference would stop the shimmer before any of these got to. */
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Which way the shimmer travels. It is a translate on a pseudo-element, so the only way to ask is
 * to pause its animation and read back where the band is.
 */
describe("Skeleton shimmer", () => {
  it.skipIf(prefersReduced).each(["ltr", "rtl"] as const)(
    "runs from the inline start to the inline end (%s)",
    (dir) => {
      const { container, unmount } = renderVapor(Fixture, { props: { animationType: "shimmer" } });

      container.dir = dir;

      const skeleton = container.querySelector<HTMLElement>("[data-slot='skeleton']")!;

      skeleton.style.width = "200px";
      skeleton.style.height = "16px";

      const [shimmer] = skeleton
        .getAnimations({ subtree: true })
        .filter((animation) => (animation.effect as KeyframeEffect).pseudoElement === "::after");

      /** The band's offset from its own box, in px: the start translate plus the keyframe's. */
      const offset = (fraction: number) => {
        shimmer!.pause();
        shimmer!.currentTime = 2000 * fraction;

        const after = getComputedStyle(skeleton, "::after");
        const start = (parseFloat(after.translate) / 100) * skeleton.offsetWidth;

        return start + new DOMMatrix(after.transform).m41;
      };

      // One width past the inline start, then one width past the inline end.
      expect(offset(0)).toBeCloseTo(dir === "ltr" ? -200 : 200, 0);
      expect(offset(0.999)).toBeCloseTo(dir === "ltr" ? 200 : -200, -1);

      unmount();
    },
  );
});
