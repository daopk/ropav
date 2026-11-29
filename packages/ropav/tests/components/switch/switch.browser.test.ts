import { expectNoA11yViolations } from "@ropav/testing/helpers/a11y";
import { renderVapor } from "@ropav/testing/helpers/vue";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { nextTick } from "vue";

import { settled } from "../../harness/settle";

import SwitchFixture from "./fixtures.vue";

const renderSwitch = (props: Record<string, unknown> = {}) => renderVapor(SwitchFixture, { props });

const slot = (container: HTMLElement, name: string) =>
  container.querySelector<HTMLElement>(`[data-slot='${name}']`)!;

/**
 * The parts of Switch only a real browser can show: that the attributes it renders are the
 * ones the stylesheet selects on, and that the thumb actually travels when the switch is on.
 */
describe("Switch (browser)", () => {
  it("paints a focus ring on the control when the input is focused by keyboard", async () => {
    const { container, unmount } = renderSwitch();
    const control = slot(container, "switch-control");

    const shadowWhenIdle = getComputedStyle(control).boxShadow;

    await userEvent.keyboard("{Tab}");
    await nextTick();

    // `status-focused` draws the ring with a box shadow and pins `outline-style: none`, so
    // the outline says nothing about whether the ring is there.
    expect(getComputedStyle(control).boxShadow).not.toBe(shadowWhenIdle);
    expect(slot(container, "switch-content").getAttribute("data-focus-visible")).toBe("true");

    unmount();
  });

  it("leaves the ring off when focus follows a pointer", async () => {
    const { container, unmount } = renderSwitch();
    const control = slot(container, "switch-control");
    const shadowWhenIdle = getComputedStyle(control).boxShadow;

    await userEvent.click(slot(container, "switch-content"));
    await nextTick();

    expect(slot(container, "switch-content").hasAttribute("data-focus-visible")).toBe(false);
    expect(getComputedStyle(control).boxShadow).toBe(shadowWhenIdle);

    unmount();
  });

  it("darkens the control on hover and fills it when on", async () => {
    const { container, unmount } = renderSwitch();
    const content = slot(container, "switch-content");
    const control = slot(container, "switch-control");

    const idle = getComputedStyle(control).backgroundColor;

    await userEvent.hover(content);
    await nextTick();

    expect(content.getAttribute("data-hovered")).toBe("true");

    // Sampled once the transition has finished, not on whichever of its frames the tick landed on:
    // the colour the stylesheet settles on is the claim, and an unsettled sample can still be the
    // colour it started from — which is byte-identical to `idle` and reads as this test failing.
    await settled(control);

    const hovered = getComputedStyle(control).backgroundColor;

    expect(hovered).not.toBe(idle);

    await userEvent.click(content);
    await nextTick();
    await settled(control);

    // The accent fill is what the checked branch of the stylesheet paints.
    expect(getComputedStyle(control).backgroundColor).not.toBe(hovered);

    unmount();
  });

  it("travels the thumb the full width of the control at every size", async () => {
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const off = renderSwitch({ size });
      const offControl = slot(off.container, "switch-control").getBoundingClientRect();
      const offThumb = slot(off.container, "switch-thumb").getBoundingClientRect();

      off.unmount();

      const on = renderSwitch({ defaultSelected: true, size });
      const onControl = slot(on.container, "switch-control").getBoundingClientRect();
      const onThumb = slot(on.container, "switch-thumb").getBoundingClientRect();

      // The thumb sits inside the control at both ends, with the same inset either side.
      expect(offThumb.left - offControl.left).toBeCloseTo(onControl.right - onThumb.right, 1);
      expect(onThumb.left).toBeGreaterThan(offThumb.left);
      expect(onThumb.right).toBeLessThanOrEqual(onControl.right);

      on.unmount();
    }
  });

  it("mirrors the thumb's travel in a right-to-left layout at every size", async () => {
    // An RTL switch starts against the right edge and ends against the left, the same inset from
    // each. This holds the mirroring, whatever logical property offsets the thumb; a physical
    // `left` would break it. That the thumb slides smoothly is the next case's to hold.
    for (const size of ["xs", "sm", "md", "lg"] as const) {
      const ends = [];

      for (const defaultSelected of [false, true]) {
        const { container, unmount } = renderSwitch({ defaultSelected, size });

        container.dir = "rtl";
        await nextTick();

        const control = slot(container, "switch-control").getBoundingClientRect();
        const thumb = slot(container, "switch-thumb").getBoundingClientRect();

        ends.push({ fromLeft: thumb.left - control.left, fromRight: control.right - thumb.right });
        unmount();
      }

      const [off, on] = ends;

      expect(off!.fromRight).toBeCloseTo(on!.fromLeft, 1);
      expect(off!.fromLeft).toBeCloseTo(on!.fromRight, 1);
      expect(on!.fromLeft).toBeLessThan(off!.fromLeft);
    }
  });

  it("slides the thumb when it toggles, and does not under reduced motion", async () => {
    const slides = async (reduceMotion: boolean) => {
      const { container, unmount } = renderSwitch();

      container.dataset["reduceMotion"] = String(reduceMotion);
      await userEvent.click(slot(container, "switch-content"));
      await nextTick();
      // A transition exists only after the style recalc that follows the change.
      await new Promise((resolve) => requestAnimationFrame(resolve));

      const thumb = slot(container, "switch-thumb");
      const properties = thumb
        .getAnimations()
        .map((animation) => (animation as CSSTransition).transitionProperty);

      await settled(thumb);
      unmount();

      // The logical property runs as the physical one it maps to.
      return properties.includes("left");
    };

    expect(await slides(false)).toBe(true);
    expect(await slides(true)).toBe(false);
  });

  it("sizes the control and the thumb at every size, and indents the help text past the track", async () => {
    // Twice as wide as it is tall, and a thumb 2px clear of it above and below at 1.375:1.
    const sizes = [
      { control: { height: 12, width: 24 }, size: "xs", thumb: { height: 8, width: 11 } },
      { control: { height: 16, width: 32 }, size: "sm", thumb: { height: 12, width: 16.5 } },
      { control: { height: 20, width: 40 }, size: "md", thumb: { height: 16, width: 22 } },
      { control: { height: 24, width: 48 }, size: "lg", thumb: { height: 20, width: 27.5 } },
    ] as const;

    for (const { control, size, thumb } of sizes) {
      const { container, unmount } = renderSwitch({
        isInvalid: true,
        size,
        withDescription: true,
        withFieldError: true,
      });

      await nextTick();

      const track = slot(container, "switch-control").getBoundingClientRect();
      const knob = slot(container, "switch-thumb").getBoundingClientRect();

      expect({ height: track.height, width: track.width }).toEqual(control);
      expect({ height: knob.height, width: knob.width }).toEqual(thumb);

      // The help text starts under the label, so past the track and the gap that follows it. The
      // error is the one `field-error.css` also pads, so it is the one the cascade can lose.
      const gap = Number.parseFloat(getComputedStyle(slot(container, "switch-content")).columnGap);

      for (const name of ["description", "field-error"]) {
        const indent = getComputedStyle(slot(container, name)).paddingInlineStart;

        expect(Number.parseFloat(indent)).toBe(track.width + gap);
      }

      unmount();
    }
  });

  it("does not travel the thumb of a disabled switch that is off", () => {
    const off = renderSwitch({ isDisabled: true });
    const offThumb = slot(off.container, "switch-thumb").getBoundingClientRect();
    const offControl = slot(off.container, "switch-control").getBoundingClientRect();

    expect(offThumb.left - offControl.left).toBeLessThan(offControl.width / 2);
    // Disabled dims the whole field rather than the thumb alone.
    expect(getComputedStyle(slot(off.container, "switch")).opacity).not.toBe("1");

    off.unmount();
  });

  it("toggles on Space and leaves the page still", async () => {
    const { container, unmount } = renderSwitch();
    const content = slot(container, "switch-content");

    await userEvent.keyboard("{Tab}");
    await userEvent.keyboard(" ");
    await nextTick();

    expect(container.querySelector("input")!.checked).toBe(true);
    expect(slot(container, "switch").getAttribute("data-selected")).toBe("true");
    expect(content.hasAttribute("data-pressed")).toBe(false);

    unmount();
  });

  it("has no accessibility violations", async () => {
    const { container, unmount } = renderSwitch({ withDescription: true });

    await nextTick();
    await expectNoA11yViolations(container);

    unmount();
  });

  it("has no accessibility violations without a visible label", async () => {
    const { container, unmount } = renderSwitch({ ariaLabel: "Enable notifications" });

    await nextTick();
    await expectNoA11yViolations(container);

    unmount();
  });
});
