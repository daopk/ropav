import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import SheetFixture from "./fixtures.vue";

/**
 * The scroll stage: the sheet is opened, closed and swiped by scrolling an oversized container, so
 * the browser drives the gesture. These run in Chromium with the rest of the suite, and again in
 * WebKit through `vitest.webkit.config.ts`, because how a scroll snaps and ends is the engine's.
 */

const mounted: { unmount: () => void }[] = [];

const render = (props: Record<string, unknown> = {}) => {
  const changes: boolean[] = [];
  const result = renderVapor(SheetFixture, {
    props: { ...props, onOpenChange: (isOpen: boolean) => changes.push(isOpen) },
  });

  mounted.push(result);

  return { changes, result };
};

const slot = (name: string) => document.body.querySelector<HTMLElement>(`[data-slot="${name}"]`);

const rect = (name: string) => slot(name)!.getBoundingClientRect();

const open = async (props: Record<string, unknown> = {}) => {
  const rendered = render(props);

  await userEvent.click(document.body.querySelector<HTMLElement>('[data-slot="sheet-trigger"]')!);
  await expect
    .poll(() => slot("sheet-overlay")?.dataset["entering"], { timeout: 3000 })
    .toBe(undefined);

  return rendered;
};

const gone = () => expect.poll(() => slot("sheet-overlay"), { timeout: 3000 }).toBeNull();

/** Scroll the stage the way a finger swiping the sheet would. */
const swipeTo = (position: number, axis: "x" | "y" = "y") => {
  slot("sheet-scroller")!.scrollTo({
    [axis === "y" ? "top" : "left"]: position,
    behavior: "smooth",
  });
};

afterEach(() => {
  while (mounted.length > 0) {
    try {
      mounted.pop()!.unmount();
    } catch {
      // Already unmounted.
    }
  }

  document.documentElement.style.overflow = "";

  for (const child of [...document.body.children]) {
    child.removeAttribute("inert");
    child.removeAttribute("aria-hidden");
  }
});

describe("Sheet stage (browser)", () => {
  it("opens by scrolling the sheet in, and takes focus once it is in", async () => {
    render();
    await userEvent.click(document.body.querySelector<HTMLElement>('[data-slot="sheet-trigger"]')!);
    await expect.poll(() => slot("sheet-overlay")).not.toBeNull();

    // On its way in it is still entering, below where it will rest, and has not taken focus.
    if (slot("sheet-overlay")!.dataset["entering"] === "true") {
      expect(rect("sheet-dialog").bottom).toBeGreaterThan(innerHeight - 1);
      expect(document.activeElement).not.toBe(slot("sheet-dialog"));
    }

    await expect
      .poll(() => slot("sheet-overlay")?.dataset["entering"], { timeout: 3000 })
      .toBe(undefined);

    expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);
    expect(document.activeElement).toBe(slot("sheet-dialog"));
  });

  it.each([
    ["bottom", "y", 0],
    ["top", "y", "max"],
    ["left", "x", "max"],
    ["right", "x", 0],
  ] as const)("closes when swiped out by its %s edge", async (placement, axis, to) => {
    const { changes } = await open({ placement });
    const scroller = slot("sheet-scroller")!;
    const max =
      axis === "y"
        ? scroller.scrollHeight - scroller.clientHeight
        : scroller.scrollWidth - scroller.clientWidth;

    swipeTo(to === "max" ? max : 0, axis);
    await gone();

    expect(changes).toEqual([true, false]);
  });

  it("goes back to rest from a short swipe that the snap carries home", async () => {
    await open();

    const scroller = slot("sheet-scroller")!;
    const rest = scroller.scrollTop;

    // A tenth of the way out: the nearest snap is the rest position.
    scroller.scrollTo({ top: rest - innerHeight / 10 });
    await expect.poll(() => scroller.scrollTop, { timeout: 3000 }).toBeCloseTo(rest, 0);

    expect(slot("sheet-overlay")).not.toBeNull();
  });

  it("cannot be swiped away when it cannot be dismissed", async () => {
    const { changes } = await open({ isDismissable: false });
    const scroller = slot("sheet-scroller")!;

    // The travel ends at the sheet, short of anywhere it could leave by.
    expect(scroller.scrollHeight - scroller.clientHeight).toBeLessThan(innerHeight / 2);

    swipeTo(0);
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(slot("sheet-overlay")).not.toBeNull();
    expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);
    expect(changes).toEqual([true]);
  });

  it("fades the page behind with the sheet's position", async () => {
    await open();

    const dim = slot("sheet-backdrop")!;
    const scroller = slot("sheet-scroller")!;
    const opacity = () => Number(getComputedStyle(dim).opacity);

    expect(opacity()).toBeCloseTo(1, 1);

    // Held half way out, with snapping off the way the handle turns it off while it drags. WebKit
    // only lets go of the snap a frame after it is switched off.
    scroller.setAttribute("data-handle-dragging", "");
    await new Promise((resolve) => requestAnimationFrame(resolve));
    scroller.scrollTop = scroller.scrollTop - rect("sheet-dialog").height / 2;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(opacity()).toBeGreaterThan(0.2);
    expect(opacity()).toBeLessThan(0.8);
  });

  it("marks itself expanded once fully in, which is when the body scrolls", async () => {
    await open();

    expect(slot("sheet-content")).toHaveAttribute("data-expanded", "true");
    expect(getComputedStyle(slot("sheet-body")!).overflowY).toBe("auto");
  });

  describe("the handle", () => {
    it("drags the sheet out and closes it", async () => {
      const { changes } = await open({ withHandle: true });
      const handle = slot("sheet-handle")!;
      const box = handle.getBoundingClientRect();

      await userEvent.dragAndDrop(handle, slot("sheet-dialog")!, {
        sourcePosition: { x: box.width / 2, y: box.height / 2 },
        targetPosition: { x: box.width / 2, y: rect("sheet-dialog").height - 2 },
      });
      await gone();

      expect(changes).toEqual([true, false]);
    });

    it("sends the sheet back to rest when dragged the other way", async () => {
      await open({ withHandle: true });

      const handle = slot("sheet-handle")!;
      const box = handle.getBoundingClientRect();

      await userEvent.dragAndDrop(handle, handle, {
        sourcePosition: { x: box.width / 2, y: box.height - 2 },
        targetPosition: { x: box.width / 2, y: 2 },
      });
      await new Promise((resolve) => setTimeout(resolve, 700));

      expect(slot("sheet-overlay")).not.toBeNull();
      expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);
      expect(slot("sheet-scroller")).not.toHaveAttribute("data-handle-dragging");
    });
  });
});
