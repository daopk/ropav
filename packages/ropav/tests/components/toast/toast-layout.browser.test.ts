import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { ToastQueue } from "@/components/toast";

import { settled } from "../../harness/settle";

import ToastFixture from "./fixtures.vue";

/**
 * How a toast lays itself out, apart from the stack's motion and interaction.
 *
 * A file of its own because these resize the viewport and add a stylesheet. Each test file gets its
 * own frame, so neither can leave the page the pointer-driven cases in `toast.browser.test.ts` run
 * in at a size or a cascade they were not written for.
 */

const mounted: { unmount: () => void }[] = [];

const render = (props: Record<string, unknown>) => {
  const result = renderVapor(ToastFixture, { props });

  mounted.push(result);

  return result;
};

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const region = () => document.body.querySelector<HTMLElement>('[data-slot="toast-region"]');

const toasts = () => [...document.body.querySelectorAll<HTMLElement>('[data-slot="toast"]')];

/** A toast arrives through the queue and the stack's own motion, so it is waited for, not ticked. */
const waitForToasts = async (count: number, budget = 2000) => {
  const started = performance.now();

  while (performance.now() - started < budget) {
    if (toasts().length === count) return;
    await nextFrame();
  }

  throw new Error(`timed out after ${budget}ms waiting for ${count} toast(s)`);
};

describe("Toast layout (browser)", () => {
  afterEach(() => {
    while (mounted.length > 0) {
      try {
        mounted.pop()!.unmount();
      } catch {
        /* already unmounted */
      }
    }
    document.body.innerHTML = "";
  });

  /**
   * The stylesheet places the one action the default content renders: beside the text from `sm`
   * (40rem), and under it below that, lined up with the title and only as wide as its label.
   */
  describe("action placement", () => {
    let initial = { height: 0, width: 0 };

    beforeAll(() => {
      initial = { height: innerHeight, width: innerWidth };
    });

    afterAll(async () => {
      // The viewport belongs to the page, and the page outlives this file.
      await page.viewport(initial.width, initial.height);
    });

    const showWithAction = async (width: number, content: Record<string, unknown> = {}) => {
      await page.viewport(width, initial.height);

      const queue = new ToastQueue();

      render({ queue, width: 360 });
      queue.add({
        actionProps: { label: "Undo", onPress: () => {} },
        description: "The file was moved to the bin",
        title: "Deleted",
        ...content,
      });
      await waitForToasts(1);
      await settled(region()!);

      const [toast] = toasts();
      const part = (name: string) =>
        toast!.querySelector<HTMLElement>(`[data-slot="${name}"]`)?.getBoundingClientRect();

      expect(toast!.querySelectorAll('[data-slot="toast-action-button"]')).toHaveLength(1);

      return { action: part("toast-action-button")!, content: part("toast-content")! };
    };

    it("sits beside the text on a wide screen", async () => {
      const { action, content } = await showWithAction(1024);

      expect(action.left).toBeGreaterThanOrEqual(content.right);
      expect(action.top).toBeLessThan(content.bottom);
    });

    it("drops under the text on a narrow screen, as wide as its label", async () => {
      const { action, content } = await showWithAction(375);

      expect(action.top).toBeGreaterThanOrEqual(content.bottom);
      expect(action.left).toBeCloseTo(content.left, 0);
      expect(action.width).toBeLessThan(content.width / 2);
    });

    it.each([
      ["with an indicator", {}],
      ["without one", { indicator: null }],
    ])("gives the text the whole width on a wide screen with no action, %s", async (_, content) => {
      await page.viewport(1024, initial.height);

      const queue = new ToastQueue();

      render({ queue, width: 360 });
      queue.add({ description: "The file was moved to the bin", title: "Deleted", ...content });
      await waitForToasts(1);
      await settled(region()!);

      const toast = toasts()[0]!;
      const text = toast.querySelector<HTMLElement>('[data-slot="toast-content"]')!;
      const padding = Number.parseFloat(getComputedStyle(toast).paddingInlineEnd);

      // No column left for an action that is not there, and no gap before it.
      expect(toast.getBoundingClientRect().right - text.getBoundingClientRect().right).toBeCloseTo(
        padding,
        0,
      );
    });

    it("lines up with the text when there is no indicator", async () => {
      const narrow = await showWithAction(375, { indicator: null });

      expect(narrow.action.left).toBeCloseTo(narrow.content.left, 0);

      // No empty first column and no gap after it: the text starts at the toast's own padding.
      const toast = toasts()[0]!.getBoundingClientRect();
      const padding = Number.parseFloat(getComputedStyle(toasts()[0]!).paddingInlineStart);

      expect(narrow.content.left - toast.left).toBeCloseTo(padding, 0);
    });
  });

  /**
   * The iOS Safari anchor only applies under `@supports (-webkit-touch-callout: none)`, which
   * Chromium never matches. Its rules are lifted out of the sheet and applied again in the same
   * layer, without the condition, so the geometry they promise can be measured here.
   */
  describe("iOS bottom anchor", () => {
    let applied: HTMLStyleElement | undefined;

    const touchCalloutRules = () => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList) => {
        for (const rule of rules) {
          if (rule instanceof CSSSupportsRule && rule.conditionText.includes("touch-callout")) {
            for (const inner of rule.cssRules) found.push(inner.cssText);
          } else if ("cssRules" in rule) {
            walk((rule as CSSGroupingRule).cssRules);
          }
        }
      };

      for (const sheet of document.styleSheets) {
        try {
          walk(sheet.cssRules);
        } catch {
          /* a sheet from another origin */
        }
      }

      return found;
    };

    beforeAll(() => {
      const rules = touchCalloutRules();

      expect(rules.length).toBeGreaterThan(0);
      applied = document.createElement("style");
      applied.textContent = `@layer components { ${rules.join("\n")} }`;
      document.head.append(applied);
    });

    afterAll(() => applied?.remove());

    const show = async (placement: string, dir = "ltr") => {
      const queue = new ToastQueue();

      render({ placement, queue, width: 360 });
      queue.add({ title: "Saved" });
      await waitForToasts(1);
      region()!.dir = dir;
      await settled(region()!);

      return {
        region: region()!.getBoundingClientRect(),
        toast: toasts()[0]!.getBoundingClientRect(),
      };
    };

    it.each(["ltr", "rtl"])(
      "collapses a centred region to an anchor and keeps the toast centred (%s)",
      async (dir) => {
        const { region: anchor, toast } = await show("bottom", dir);

        expect(anchor.width).toBe(0);
        expect(toast.width).toBeCloseTo(Math.min(360, innerWidth - 32), 0);
        expect(toast.left + toast.width / 2).toBeCloseTo(innerWidth / 2, 0);
      },
    );

    it("keeps a start or end toast against its own edge", async () => {
      const start = await show("bottom start");

      expect(start.region.width).toBe(0);
      expect(start.toast.left).toBeCloseTo(16, 0);

      mounted.pop()!.unmount();

      const end = await show("bottom end");

      expect(end.region.width).toBe(0);
      expect(end.toast.right).toBeCloseTo(innerWidth - 16, 0);
    });
  });
});
