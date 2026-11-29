import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";
import { cdp, userEvent } from "vitest/browser";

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

/**
 * Waits for the stage to come to rest: no eased release from the handle running, and the same
 * scroll position for several frames in a row. Waited on rather than timed, since a smooth scroll
 * on a loaded machine, or in another engine, can outlast any fixed wait.
 */
const still = async (frames = 5) => {
  const scroller = slot("sheet-scroller")!;
  const read = () => `${scroller.scrollLeft} ${scroller.scrollTop}`;
  const started = performance.now();
  let last = read();
  let same = 0;

  while (same < frames) {
    if (performance.now() - started > 3000) throw new Error("The sheet never came to rest.");

    await new Promise((resolve) => requestAnimationFrame(resolve));

    const now = read();

    same = now === last && !scroller.hasAttribute("data-handle-dragging") ? same + 1 : 0;
    last = now;
  }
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

  /**
   * The exit resolves when the observer sees the sheet leave, with a two-second budget behind it for
   * a scroll the browser never reports the end of. These assert the event, so a sheet that only ever
   * leaves on the budget — late, and looking stuck — fails rather than passing two seconds later.
   */
  it.each([
    ["bottom", true],
    ["top", true],
    ["bottom", false],
    ["top", false],
  ] as const)(
    "scrolls a %s sheet out until it is seen leaving (dismissable: %s)",
    async (placement, isDismissable) => {
      await open({ isDismissable, placement });

      let seen = false;

      slot("sheet-overlay")!.addEventListener("rp-sheet-close", () => {
        seen = true;
      });

      if (isDismissable) {
        await userEvent.keyboard("{Escape}");
      } else {
        await userEvent.click(
          [...slot("sheet-dialog")!.querySelectorAll<HTMLElement>("button")].find(
            (button) => button.textContent?.trim() === "Done",
          )!,
        );
      }

      await gone();

      expect(seen).toBe(true);
    },
  );

  it("cannot be swiped away from the top either when it cannot be dismissed", async () => {
    const { changes } = await open({ isDismissable: false, placement: "top" });
    const scroller = slot("sheet-scroller")!;

    swipeTo(scroller.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(slot("sheet-overlay")).not.toBeNull();
    expect(rect("sheet-dialog").top).toBeCloseTo(0, 0);
    expect(changes).toEqual([true]);
  });

  it("rests on the viewport, not the top of the page, on a page scrolled down", async () => {
    const tall = document.createElement("div");

    tall.style.height = "4000px";
    document.body.append(tall);
    window.scrollTo(0, 1500);

    try {
      const { changes } = await open();
      // Read after opening: pressing the trigger scrolls it into view first.
      const scrolledTo = window.scrollY;

      expect(scrolledTo).toBeGreaterThan(0);
      expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);

      swipeTo(0);
      await gone();

      expect(changes).toEqual([true, false]);
      expect(window.scrollY).toBe(scrolledTo);
    } finally {
      tall.remove();
      window.scrollTo(0, 0);
    }
  });

  it.each(["bottom", "right"] as const)(
    "hands a right-to-left page's direction back to a %s panel",
    async (placement) => {
      document.documentElement.dir = "rtl";

      try {
        await open({ placement });

        // The scroller runs left to right for its geometry; what is inside reads the page's way.
        expect(getComputedStyle(slot("sheet-scroller")!).direction).toBe("ltr");
        expect(getComputedStyle(slot("sheet-dialog")!).direction).toBe("rtl");
      } finally {
        document.documentElement.dir = "";
      }
    },
  );

  // Emulating the media query needs the DevTools protocol, which only Chromium has here.
  it.skipIf(!navigator.userAgent.includes("Chrome"))(
    "opens and closes without scrolling the way there under reduced motion",
    async () => {
      await cdp().send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-motion", value: "reduce" }],
      });

      try {
        await open();

        expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);

        const started = performance.now();

        await userEvent.keyboard("{Escape}");
        await gone();

        // No scroll to wait for: well inside the smooth scroll's few hundred milliseconds.
        expect(performance.now() - started).toBeLessThan(300);
      } finally {
        await cdp().send("Emulation.setEmulatedMedia", { features: [] });
      }
    },
  );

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

    it.each([
      ["top", 0, -1],
      ["left", -1, 0],
      ["right", 1, 0],
    ] as const)("drags a %s sheet out by its handle and closes it", async (placement, x, y) => {
      const { changes } = await open({ placement, withHandle: true });
      const handle = slot("sheet-handle")!;
      const box = handle.getBoundingClientRect();
      const dialog = rect("sheet-dialog");
      // Most of the way out along its own axis, slowly, so the distance closes it, not a flick.
      const distance = (y === 0 ? dialog.width : dialog.height) * 0.6;
      const init = { bubbles: true, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };
      const at = (share: number) => ({
        clientX: box.left + box.width / 2 + x * distance * share,
        clientY: box.top + box.height / 2 + y * distance * share,
      });

      handle.dispatchEvent(new PointerEvent("pointerdown", { ...init, ...at(0) }));

      for (let step = 1; step <= 10; step++) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        handle.dispatchEvent(new PointerEvent("pointermove", { ...init, ...at(step / 10) }));
      }

      await new Promise((resolve) => setTimeout(resolve, 150));
      handle.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0, ...at(1) }));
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
      await still();

      expect(slot("sheet-overlay")).not.toBeNull();
      expect(rect("sheet-dialog").bottom).toBeCloseTo(innerHeight, 0);
      expect(slot("sheet-scroller")).not.toHaveAttribute("data-handle-dragging");
    });
  });
  describe("snap points", () => {
    /** How much of the dialog is on screen, measured from the edge it rests against. */
    const showing = (placement: "bottom" | "top" | "left" | "right" = "bottom") => {
      const box = rect("sheet-dialog");

      if (placement === "bottom") return innerHeight - box.top;
      if (placement === "top") return box.bottom;
      if (placement === "left") return box.right;

      return innerWidth - box.left;
    };

    const frames = async (count = 3) => {
      for (let index = 0; index < count; index++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };

    /**
     * A pointer drag on the handle. Slow is a drag of events far enough apart, held still before
     * letting go, that it is no flick; fast is a flick; held is a flick's pull, then held still. The
     * framework's own drag cannot do any of them: it is one jump, and loses the handle as the handle
     * moves with it.
     */
    const dragHandle = async (distance: number, speed: "slow" | "fast" | "held") => {
      const handle = slot("sheet-handle")!;
      const box = handle.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const init = { bubbles: true, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };
      const at = (offset: number) => ({ clientX: x, clientY: y + offset });
      const steps = speed === "slow" ? 10 : 3;
      const gap = speed === "slow" ? 40 : 8;

      handle.dispatchEvent(new PointerEvent("pointerdown", { ...init, ...at(0) }));

      for (let step = 1; step <= steps; step++) {
        await new Promise((resolve) => setTimeout(resolve, gap));
        handle.dispatchEvent(
          new PointerEvent("pointermove", { ...init, ...at((distance * step) / steps) }),
        );
      }

      // Held still before letting go: a pointer that is not moving sends no events at all.
      if (speed !== "fast") {
        await new Promise((resolve) => setTimeout(resolve, speed === "held" ? 500 : 150));
      }

      handle.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0, ...at(distance) }));
    };

    it("opens at the first point, not expanded, with the page still clear", async () => {
      await open({ snapPoints: [148, 355], withTallBody: true });

      expect(showing()).toBeCloseTo(148, 0);
      expect(slot("sheet-content")).toHaveAttribute("data-snap-points", "true");
      expect(slot("sheet-content")).not.toHaveAttribute("data-expanded");
      expect(getComputedStyle(slot("sheet-body")!).overflowY).not.toBe("auto");
      expect(Number(getComputedStyle(slot("sheet-backdrop")!).opacity)).toBeLessThan(0.05);
    });

    it.each(["bottom", "top", "left", "right"] as const)(
      "reads a percentage as a share of a %s sheet",
      async (placement) => {
        await open({ placement, snapPoints: ["33%", "66%"], withTallBody: true });

        const size =
          placement === "bottom" || placement === "top"
            ? rect("sheet-dialog").height
            : rect("sheet-dialog").width;

        expect(showing(placement)).toBeCloseTo(size * 0.33, 0);
      },
    );

    it("is snapped to by the browser's own scrolling, not only by the handle", async () => {
      await open({ snapPoints: [148, 355], withTallBody: true });

      const scroller = slot("sheet-scroller")!;

      // Most of the way from the first point to the second, then left to the browser.
      scroller.scrollTo({ top: scroller.scrollTop + (355 - 148) * 0.8 });
      await expect.poll(() => showing(), { timeout: 3000 }).toBeCloseTo(355, 0);
      await still();

      expect(showing()).toBeCloseTo(355, 0);
      expect(slot("sheet-overlay")).not.toBeNull();
    });

    it("dims the page and lets the body scroll only once drawn out past the last point", async () => {
      await open({ snapPoints: [148, 355], withTallBody: true });

      const scroller = slot("sheet-scroller")!;

      swipeTo(scroller.scrollHeight);
      // Waited on rather than timed: a smooth scroll on a loaded machine can outlast any fixed wait.
      await expect
        .poll(() => slot("sheet-content")?.dataset["expanded"], { timeout: 3000 })
        .toBe("true");
      await frames();

      expect(showing()).toBeCloseTo(rect("sheet-dialog").height, 0);
      expect(getComputedStyle(slot("sheet-body")!).overflowY).toBe("auto");
      expect(Number(getComputedStyle(slot("sheet-backdrop")!).opacity)).toBeCloseTo(1, 1);
    });

    it("lands a slow handle drag on the nearest point, and stays there", async () => {
      await open({ snapPoints: [148, 355], withHandle: true, withTallBody: true });

      // Up from 148px to 300px showing: nearer 355 than 148 or the whole sheet.
      await dragHandle(-(300 - 148), "slow");
      await still();

      expect(showing()).toBeCloseTo(355, 0);
      expect(slot("sheet-scroller")).not.toHaveAttribute("data-handle-dragging");

      // Snapping is back on, and the browser agrees this is a place to rest.
      await frames(5);

      expect(showing()).toBeCloseTo(355, 0);
    });

    it("lands a handle drag on the sheet's own points, not on snap points in its body", async () => {
      await open({ snapPoints: [148, 355], withHandle: true, withTallBody: true });

      const scroller = slot("sheet-scroller")!;

      swipeTo(scroller.scrollHeight);
      await expect
        .poll(() => slot("sheet-content")?.dataset["expanded"], { timeout: 3000 })
        .toBe("true");
      await frames();

      const expanded = scroller.scrollTop;
      const body = slot("sheet-body")!;

      // Content of the caller's own that snaps inside the body, which is a scroller of its own.
      for (let row = 0; row < 40; row++) {
        const item = document.createElement("div");

        item.style.cssText = "height: 100px; scroll-snap-align: start";
        body.append(item);
      }

      body.scrollTop = 1530;

      // Down a little from fully drawn out: nearer all of it than the last point.
      await dragHandle(150, "slow");

      // Every frame of the release, until it hands back to the browser's snapping, which would
      // pull a wrong landing back and hide it.
      const released = scroller.scrollTop;
      const path: number[] = [];

      while (scroller.hasAttribute("data-handle-dragging")) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        path.push(scroller.scrollTop);
      }

      // Straight on to all of it showing, never back towards a point inside the body.
      expect(Math.min(...path)).toBeGreaterThanOrEqual(released - 1);
      expect(path.at(-1)).toBeCloseTo(expanded, 0);
    });

    it("carries a flick of the handle on to the next point", async () => {
      await open({ snapPoints: [148, 355], withHandle: true, withTallBody: true });

      // A short, fast pull up: nearer 148 than 355, but a flick goes on to the next.
      await dragHandle(-40, "fast");
      await still();

      expect(showing()).toBeCloseTo(355, 0);
    });

    it("does not carry on a fast pull that was held still before letting go", async () => {
      await open({ snapPoints: [148, 355], withHandle: true, withTallBody: true });

      // The flick's pull, but held: whatever speed it had is gone by the time it is let go.
      await dragHandle(-40, "held");
      await still();

      expect(showing()).toBeCloseTo(148, 0);
    });

    it("draws the sheet out to bring a control focused from the keyboard on screen", async () => {
      await open({ snapPoints: [148, 355], withTallBody: true });

      const done = [...slot("sheet-dialog")!.querySelectorAll<HTMLElement>("button")].find(
        (button) => button.textContent?.trim() === "Done",
      )!;

      // Below the screen while the sheet rests at its first point.
      expect(done.getBoundingClientRect().top).toBeGreaterThan(innerHeight);

      for (let press = 0; press < 10 && document.activeElement !== done; press++) {
        await userEvent.keyboard("{Tab}");
      }

      expect(document.activeElement).toBe(done);
      await expect
        .poll(() => slot("sheet-content")?.dataset["expanded"], { timeout: 3000 })
        .toBe("true");
      await frames();

      expect(done.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
    });

    it.each([
      ["a bottom sheet that cannot be dismissed", { isDismissable: false }, "Done"],
      ["a top sheet", { placement: "top" }, "In the body"],
    ] as const)("draws %s out for a control focused off screen", async (_, props, text) => {
      await open({ ...props, snapPoints: [148, 355], withTallBody: true });

      const control = [...slot("sheet-dialog")!.querySelectorAll<HTMLElement>("button")].find(
        (button) => button.textContent?.trim() === text,
      )!;
      const inView = () => {
        const box = control.getBoundingClientRect();

        return box.top >= 0 && box.bottom <= innerHeight;
      };

      expect(inView()).toBe(false);

      control.focus();
      await expect
        .poll(() => slot("sheet-content")?.dataset["expanded"], { timeout: 3000 })
        .toBe("true");
      await frames();

      expect(inView()).toBe(true);
    });

    it("brings a control far down the body on screen once the sheet is drawn out", async () => {
      await open({ snapPoints: [148, 355], withTallBody: true });

      const last = document.createElement("button");

      last.textContent = "Last in the body";
      slot("sheet-body")!.append(last);
      last.focus();
      await expect
        .poll(() => slot("sheet-content")?.dataset["expanded"], { timeout: 3000 })
        .toBe("true");
      await frames();

      const box = last.getBoundingClientRect();

      expect(box.top).toBeGreaterThanOrEqual(0);
      expect(box.bottom).toBeLessThanOrEqual(innerHeight);
    });

    it("closes when its handle is flicked down from the first point", async () => {
      const { changes } = await open({
        snapPoints: [148, 355],
        withHandle: true,
        withTallBody: true,
      });

      await dragHandle(60, "fast");
      await gone();

      expect(changes).toEqual([true, false]);
    });

    it.each([
      ["bottom", 0],
      ["top", "max"],
    ] as const)("closes a %s sheet swiped out from its first point", async (placement, to) => {
      const { changes } = await open({ placement, snapPoints: [148, 355], withTallBody: true });
      const scroller = slot("sheet-scroller")!;

      swipeTo(to === "max" ? scroller.scrollHeight - scroller.clientHeight : 0);
      await gone();

      expect(changes).toEqual([true, false]);
    });

    it("opens at its first point when that is not its smallest, though it cannot be dismissed", async () => {
      // A short sheet, so half of it is less than 120px: the smallest point is the second.
      await open({ isDismissable: false, snapPoints: [120, "50%"] });

      expect(rect("sheet-dialog").height / 2).toBeLessThan(120);

      // Still there once it has settled into its clamped geometry, which shortens the scroll range.
      await still();

      expect(showing()).toBeCloseTo(120, 0);
    });

    it("stops at the smallest point when it cannot be dismissed, and still closes promptly", async () => {
      const { changes } = await open({
        isDismissable: false,
        snapPoints: [120, "50%"],
        withTallBody: true,
      });

      expect(showing()).toBeCloseTo(120, 0);

      swipeTo(0);
      await still();

      expect(showing()).toBeCloseTo(120, 0);
      expect(changes).toEqual([true]);

      // Out to the second point and back down: it moves between points, just not below them.
      const scroller = slot("sheet-scroller")!;

      swipeTo(scroller.scrollTop + rect("sheet-dialog").height / 2 - 120);
      await expect
        .poll(() => showing(), { timeout: 3000 })
        .toBeCloseTo(rect("sheet-dialog").height / 2, 0);
      await still();

      expect(showing()).toBeCloseTo(rect("sheet-dialog").height / 2, 0);

      let seen = false;

      slot("sheet-overlay")!.addEventListener("rp-sheet-close", () => {
        seen = true;
      });

      const started = performance.now();

      await userEvent.click(
        [...slot("sheet-dialog")!.querySelectorAll<HTMLElement>("button")].find(
          (button) => button.textContent?.trim() === "Done",
        )!,
      );
      await gone();

      expect(seen).toBe(true);
      expect(performance.now() - started).toBeLessThan(1500);
    });
  });
});
