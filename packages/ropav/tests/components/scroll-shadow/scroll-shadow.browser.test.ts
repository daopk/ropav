import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";
import { nextTick, reactive } from "vue";

import Fixture from "./fixtures.vue";

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("ScrollShadow (browser)", () => {
  it("tracks real vertical layout from start through both edges to the end", async () => {
    const screen = renderVapor(Fixture, {
      props: { class: "h-[120px]", contentSize: 400 },
    });
    const root = screen.container.querySelector<HTMLElement>("[data-slot='scroll-shadow']")!;

    await nextTick();
    await nextFrame();
    await nextFrame();

    expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
    expect(root).toHaveAttribute("data-bottom-scroll", "true");

    root.scrollTop = 100;
    root.dispatchEvent(new Event("scroll"));
    await nextFrame();

    expect(root).toHaveAttribute("data-top-bottom-scroll", "true");

    root.scrollTop = root.scrollHeight;
    root.dispatchEvent(new Event("scroll"));
    await nextFrame();

    expect(root).toHaveAttribute("data-top-scroll", "true");
    expect(root).toHaveAttribute("data-bottom-scroll", "false");
  });

  /*
   * The gap a `ResizeObserver` on the container alone cannot see: the region keeps its size and
   * what is inside it grows. An accordion opening inside a scroll shadow does exactly this, and
   * nothing here scrolls, so without watching the content the fade only turns up once the reader
   * scrolls — by which point it has stopped being the hint it exists to be.
   *
   * `hideScrollBar` is what makes this the real test rather than an accident: a scrollbar taking
   * layout width would resize the container and set the check off for the wrong reason, and on a
   * platform with overlay scrollbars it never would.
   */
  it("notices the content growing under it, with nothing scrolled and nothing resized", async () => {
    const props = reactive({ class: "h-[120px]", contentSize: 60, hideScrollBar: true });
    const screen = renderVapor(Fixture, { props });
    const root = screen.container.querySelector<HTMLElement>("[data-slot='scroll-shadow']")!;

    await nextTick();
    await nextFrame();
    await nextFrame();

    expect(root.scrollHeight).toBeLessThanOrEqual(root.clientHeight);
    // Reported as `false` rather than dropped, which is how a settled check says "nothing beyond".
    expect(root).toHaveAttribute("data-bottom-scroll", "false");

    props.contentSize = 400;
    await nextTick();
    await nextFrame();
    await nextFrame();

    expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
    expect(root.scrollTop).toBe(0);
    expect(root).toHaveAttribute("data-bottom-scroll", "true");
  });

  /**
   * Where scroll timelines exist, automatic mode takes the fade from the scroll position in CSS
   * alone. These mount the classes on a bare element, with no hook to write the edge attributes,
   * so what they read is the stylesheet's answer and nothing measured.
   */
  describe("scroll-driven fade", () => {
    const hosts: HTMLElement[] = [];

    afterEach(() => {
      for (const host of hosts.splice(0)) host.remove();
    });

    const bare = ({
      content = 400,
      dir = "ltr",
      mode = "auto",
      offset = 0,
      orientation = "vertical",
    }: {
      content?: number;
      dir?: string;
      mode?: string;
      offset?: number;
      orientation?: "horizontal" | "vertical";
    } = {}) => {
      const root = document.createElement("div");
      const inner = document.createElement("div");

      root.className = `rp-scroll-shadow rp-scroll-shadow--${orientation} rp-scroll-shadow--fade`;
      root.dataset["scrollShadowMode"] = mode;
      root.dir = dir;
      root.style.cssText = `width: 120px; height: 120px; --scroll-shadow-offset: ${offset}px`;
      inner.style.cssText = `width: ${content}px; height: ${content}px`;
      root.append(inner);
      document.body.append(root);
      hosts.push(root);

      return root;
    };

    const fades = (root: HTMLElement) => {
      const style = getComputedStyle(root);

      return {
        end: style.getPropertyValue("--scroll-shadow-end-fade").trim(),
        start: style.getPropertyValue("--scroll-shadow-start-fade").trim(),
      };
    };

    const scrollTo = async (root: HTMLElement, position: number, axis: "left" | "top" = "top") => {
      root.scrollTo({ [axis]: position, behavior: "instant" });
      await nextFrame();
    };

    it("is supported by the browser the suite runs in", () => {
      // Every case below reads the scroll-driven branch; without support they would only be
      // reading the fallback and proving nothing about it.
      expect(CSS.supports("animation-timeline: scroll(self)")).toBe(true);
    });

    it("fades the far edge on the first frame, with nothing measured", async () => {
      const root = bare();

      await nextFrame();

      expect(root.attributes.getNamedItem("data-bottom-scroll")).toBeNull();
      expect(fades(root)).toEqual({ end: "40px", start: "0px" });
      expect(getComputedStyle(root).maskImage).not.toBe("none");
    });

    it("follows the scroll position to both edges and then the far end", async () => {
      const root = bare();

      await nextFrame();
      await scrollTo(root, 100);
      expect(fades(root)).toEqual({ end: "40px", start: "40px" });

      await scrollTo(root, root.scrollHeight);
      expect(fades(root)).toEqual({ end: "0px", start: "40px" });
    });

    it("waits out the offset before the near edge starts to fade", async () => {
      const root = bare({ offset: 20 });

      await nextFrame();
      await scrollTo(root, 10);
      expect(fades(root).start).toBe("0px");

      await scrollTo(root, 40);
      expect(fades(root).start).toBe("20px");
    });

    it("leaves both edges clear when nothing overflows", async () => {
      const root = bare({ content: 60 });

      await nextFrame();

      expect(fades(root)).toEqual({ end: "0px", start: "0px" });
    });

    it.each([
      ["ltr", "90deg"],
      ["rtl", "270deg"],
    ])("turns the horizontal gradient to follow the reading direction (%s)", async (dir, angle) => {
      const root = bare({ dir, orientation: "horizontal" });

      await nextFrame();

      expect(getComputedStyle(root).getPropertyValue("--scroll-linear-gradient")).toContain(angle);
      // At the start in either direction: only the far edge fades.
      expect(fades(root)).toEqual({ end: "40px", start: "0px" });
    });

    it("drops the animation once the hook has measured no overflow", async () => {
      const root = bare();

      await nextFrame();
      await scrollTo(root, 100);
      root.dataset["topScroll"] = "false";
      root.dataset["bottomScroll"] = "false";
      await nextFrame();

      expect(getComputedStyle(root).animationName).toBe("none");
      expect(fades(root)).toEqual({ end: "0px", start: "0px" });
    });

    /*
     * Where scroll timelines are missing, an automatic root falls back on the attribute-driven mask,
     * which paints whatever `--scroll-linear-gradient` resolves to. Inherited, that would be the fade
     * of a scroll shadow around it, drawn over content that has nothing to scroll. The fallback
     * itself cannot be reached in a browser that has scroll timelines, so this checks what it rests
     * on: a root never sees the gradient of one it sits inside.
     */
    it("keeps a fade to its own root, away from one nested inside it", async () => {
      const outer = bare({ mode: "manual" });
      const nested = document.createElement("div");

      nested.className = "rp-scroll-shadow rp-scroll-shadow--vertical rp-scroll-shadow--fade";
      nested.dataset["scrollShadowMode"] = "manual";
      outer.append(nested);
      outer.dataset["bottomScroll"] = "true";
      await nextFrame();

      expect(getComputedStyle(outer).getPropertyValue("--scroll-linear-gradient")).toContain(
        "180deg",
      );
      expect(getComputedStyle(nested).getPropertyValue("--scroll-linear-gradient")).toBe("");
    });

    it("leaves controlled mode to the attributes", async () => {
      const root = bare({ mode: "manual" });

      await nextFrame();

      expect(getComputedStyle(root).animationName).toBe("none");
      expect(getComputedStyle(root).maskImage).toBe("none");

      root.dataset["bottomScroll"] = "true";
      await nextFrame();

      expect(getComputedStyle(root).getPropertyValue("--scroll-linear-gradient")).toContain(
        "180deg",
      );
    });
  });

  it("renders automatic mode only while it detects, and carries the offset", async () => {
    const props = reactive({ class: "h-[120px]", offset: 12, visibility: "auto" as string });
    const screen = renderVapor(Fixture, { props });
    const root = screen.container.querySelector<HTMLElement>("[data-slot='scroll-shadow']")!;

    await nextTick();

    expect(root).toHaveAttribute("data-scroll-shadow-mode", "auto");
    expect(root.style.getPropertyValue("--scroll-shadow-offset")).toBe("12px");

    props.visibility = "bottom";
    await nextTick();

    expect(root).toHaveAttribute("data-scroll-shadow-mode", "manual");
  });
});
