import { PALETTE_CONTRAST_DEBT, expectNoA11yViolations } from "@ropav/testing/helpers/a11y";
import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { nextTick } from "vue";

import SheetFixture from "./fixtures.vue";

const mounted: { unmount: () => void }[] = [];

const render = (props: Record<string, unknown> = {}) => {
  const result = renderVapor(SheetFixture, { props });

  mounted.push(result);

  return result;
};

type RenderResult = ReturnType<typeof render>;

const slot = (name: string) => document.body.querySelector<HTMLElement>(`[data-slot="${name}"]`);

const finished = async (element: Element | null) => {
  if (!element) return;
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
  await nextTick();
};

/** The sheet's own trigger, found in the document: inside a modal it is teleported too. */
const triggerOf = () =>
  [...document.body.querySelectorAll<HTMLElement>('[data-slot="sheet-trigger"]')].at(-1)!;

/** Opened, and scrolled all the way in: the overlay drops `data-entering` once the scroll ends. */
const open = async (_result?: RenderResult) => {
  await userEvent.click(triggerOf());
  await expect
    .poll(() => slot("sheet-overlay")?.dataset["entering"], { timeout: 3000 })
    .toBe(undefined);
  await expect.poll(() => slot("sheet-overlay")).not.toBeNull();
};

/** Closed, and scrolled all the way out: the overlay leaves the document once the scroll ends. */
const gone = () => expect.poll(() => slot("sheet-overlay"), { timeout: 3000 }).toBeNull();

const rect = (name: string) => slot(name)!.getBoundingClientRect();

/** A button inside the sheet, which is teleported out of the rendered container. */
const dialogButton = (name: string) =>
  [...slot("sheet-dialog")!.querySelectorAll<HTMLElement>("button")].find(
    (button) => button.textContent?.trim() === name,
  )!;

afterEach(() => {
  while (mounted.length > 0) {
    try {
      mounted.pop()!.unmount();
    } catch {
      // Already unmounted by the case itself.
    }
  }

  // The scroll lock and the `inert` marking live outside the sheet, and a leaked `inert` makes
  // every later press time out instead of failing.
  document.documentElement.style.overflow = "";
  document.documentElement.dir = "";

  for (const child of [...document.body.children]) {
    child.removeAttribute("inert");
    child.removeAttribute("aria-hidden");
  }
});

describe("Sheet (browser)", () => {
  describe("placement", () => {
    it.each([
      ["bottom", "ltr"],
      ["top", "ltr"],
      ["left", "ltr"],
      ["right", "ltr"],
      ["left", "rtl"],
      ["right", "rtl"],
    ])("rests the panel against the %s edge (%s)", async (placement, dir) => {
      document.documentElement.dir = dir;

      const result = render({ placement });

      await open(result);

      // The dialog rather than the panel, whose box carries the overscroll room past its edge.
      const panel = rect("sheet-dialog");
      const edges: Record<string, number> = {
        bottom: innerHeight - panel.bottom,
        left: panel.left,
        right: innerWidth - panel.right,
        top: panel.top,
      };

      expect(edges[placement]).toBeCloseTo(0, 0);

      // Across the other axis it spans the screen; along its own it keeps to its content.
      if (placement === "top" || placement === "bottom") {
        expect(panel.width).toBeCloseTo(innerWidth, 0);
        expect(panel.height).toBeLessThan(innerHeight);
      } else {
        expect(panel.height).toBeCloseTo(innerHeight, 0);
        expect(panel.width).toBeLessThan(innerWidth);
      }
    });

    it("slides in from its own edge", async () => {
      render({ placement: "right" });

      await userEvent.click(triggerOf());
      await nextTick();
      await nextTick();

      // On its way in it is still out past the right edge it comes from.
      expect(rect("sheet-dialog").left).toBeGreaterThan(innerWidth - rect("sheet-dialog").width);

      await expect
        .poll(() => slot("sheet-overlay")?.dataset["entering"], { timeout: 3000 })
        .toBe(undefined);

      expect(rect("sheet-dialog").right).toBeCloseTo(innerWidth, 0);
    });

    it("holds a detached sheet off every edge, rounded all round", async () => {
      const result = render({ isDetached: true });

      await open(result);

      const panel = rect("sheet-dialog");
      const style = getComputedStyle(slot("sheet-content")!);

      expect(innerHeight - panel.bottom).toBeCloseTo(8, 0);
      expect(panel.left).toBeCloseTo(8, 0);
      expect(innerWidth - panel.right).toBeCloseTo(8, 0);
      expect(style.borderBottomLeftRadius).toBe(style.borderTopLeftRadius);
      expect(Number.parseFloat(style.borderBottomLeftRadius)).toBeGreaterThan(0);
    });
  });

  describe("dismissal", () => {
    it("closes on a press beside the panel, and gives focus back to the trigger", async () => {
      const result = render();

      await open(result);

      expect(document.activeElement).toBe(slot("sheet-dialog"));

      // The top-left corner of the scroller, nowhere near a bottom sheet. The dimming layer under it
      // is inert, as the rest of the page is.
      expect(slot("sheet-backdrop")!.inert).toBe(true);
      await userEvent.click(slot("sheet-scroller")!, { position: { x: 4, y: 4 } });
      await gone();

      expect(document.activeElement).toBe(triggerOf());
    });

    it("closes on Escape", async () => {
      const result = render();

      await open(result);
      await userEvent.keyboard("{Escape}");
      await gone();
    });

    it("stays open for a press outside or Escape when it cannot be dismissed, but closes from inside", async () => {
      const result = render({ isDismissable: false });

      await open(result);
      await userEvent.click(slot("sheet-scroller")!, { position: { x: 4, y: 4 } });
      await userEvent.keyboard("{Escape}");
      await nextTick();

      expect(slot("sheet-overlay")).not.toBeNull();

      await userEvent.click(dialogButton("Done"));
      await gone();
    });

    it("leaves a button inside the panel as an ordinary button", async () => {
      const result = render();

      await open(result);
      await userEvent.click(
        document.body.querySelector<HTMLElement>('[data-testid="body-button"]')!,
      );
      await nextTick();

      expect(slot("sheet-overlay")).not.toBeNull();
    });
  });

  describe("stacking", () => {
    it("lands above a modal it is opened from", async () => {
      const result = render({ insideModal: true });

      await nextTick();
      await finished(document.body.querySelector('[data-slot="modal-backdrop"]'));
      await open(result);

      const panel = rect("sheet-dialog");
      const hit = document.elementFromPoint(
        panel.left + panel.width / 2,
        panel.top + panel.height / 2,
      );

      expect(slot("sheet-content")!.contains(hit)).toBe(true);
      expect(hit?.closest('[data-slot="modal-dialog"]')).toBeNull();
    });
  });

  describe("accessibility", () => {
    it("is named by its heading, or by its trigger without one", async () => {
      const named = render();

      await open(named);

      expect(slot("sheet-dialog")).toHaveAccessibleName("Sheet heading");

      named.unmount();
      mounted.pop();

      const unnamed = render({ withoutHeading: true });

      await open(unnamed);

      expect(slot("sheet-dialog")).toHaveAccessibleName("Open sheet");
    });

    it("hides the handle from assistive technology", async () => {
      const result = render({ withHandle: true });

      await open(result);

      expect(slot("sheet-handle")).toHaveAttribute("aria-hidden", "true");
      expect(slot("sheet-handle-bar")).not.toBeNull();
    });

    it("has no violations while open", async () => {
      const result = render({ withHandle: true });

      await open(result);
      await expectNoA11yViolations(slot("sheet-dialog")!, PALETTE_CONTRAST_DEBT);
    });
  });
});
