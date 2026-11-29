import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";

import Fixture from "./fixtures.vue";

const render = (props: Record<string, unknown> = {}) => renderVapor(Fixture, { props });

const itemFor = (container: HTMLElement, key: string) =>
  container.querySelector<HTMLElement>(`[data-slot="menu-item"][data-key="${key}"]`)!;

const labelIn = (item: HTMLElement) => item.querySelector<HTMLElement>('[data-slot="label"]')!;

const ITEMS = [
  { id: "copy", label: "Copy" },
  { id: "forget", label: "Forget", variant: "danger" as const },
];

const probes: HTMLElement[] = [];

/** What a value expression resolves to, read the way the browser resolves it for a component. */
const resolve = (value: string) => {
  const probe = document.createElement("div");

  document.body.appendChild(probe);
  probes.push(probe);
  probe.style.color = value;

  return getComputedStyle(probe).color;
};

afterEach(() => {
  for (const probe of probes.splice(0)) probe.remove();
});

/**
 * What the danger variant paints, which no jsdom test can reach.
 *
 * The class landing is not the assertion — that held throughout a release where the variant
 * painted nothing, because both rules it carried were descendant selectors and an item's own text
 * is not a descendant. So each case here reads a colour off the element a reader would be looking
 * at, and the item beside it is what keeps a green result from meaning the theme paints everything
 * danger.
 */
describe("Menu (browser)", () => {
  describe("the danger variant", () => {
    it("colours an item whose text sits straight in the slot", () => {
      const { container, unmount } = render({ items: ITEMS });
      const forget = itemFor(container, "forget");

      expect(forget).toHaveClass("rp-menu-item--danger");
      expect(getComputedStyle(forget).color).toBe(resolve("var(--rp-danger)"));
      expect(getComputedStyle(itemFor(container, "copy")).color).not.toBe(
        resolve("var(--rp-danger)"),
      );

      unmount();
    });

    /*
     * The composition the docs demo uses, and the reason the rule on the item is additive rather
     * than a replacement: a label sets a colour on itself, so it does not inherit the item's — it
     * has to be overridden where it is declared. The plain item is the half that proves that
     * override is still load-bearing; without it this text falls back to the line below.
     */
    it("colours an item whose text is wrapped in a label", () => {
      const { container, unmount } = render({ items: ITEMS, withLabel: true });

      expect(getComputedStyle(labelIn(itemFor(container, "forget"))).color).toBe(
        resolve("var(--rp-danger)"),
      );
      expect(getComputedStyle(labelIn(itemFor(container, "copy"))).color).toBe(
        resolve("var(--rp-foreground)"),
      );

      unmount();
    });

    /*
     * The pairing to keep an eye on, because both halves want the same element: disabling dims the
     * item rather than recolouring it, so the two rules never compete and a disabled danger item
     * stays recognisably danger. A disabled rule reaching for `color` would take this over — it
     * sits earlier in the file, but on a longer selector.
     */
    it("survives being disabled, which dims the item rather than recolouring it", () => {
      const { container, unmount } = render({ disabledKeys: ["forget"], items: ITEMS });
      const forget = itemFor(container, "forget");

      expect(forget).toHaveAttribute("data-disabled", "true");
      expect(getComputedStyle(forget).color).toBe(resolve("var(--rp-danger)"));
      expect(Number(getComputedStyle(forget).opacity)).toBeLessThan(1);

      unmount();
    });
  });

  /*
   * Built from the classes rather than through a submenu trigger, because the question is only
   * where the stylesheet puts three boxes, and a row that both selects and opens a submenu is a
   * composition the stylesheet has to allow whichever component produced it.
   */
  describe("the indicators", () => {
    const row = (dir: "ltr" | "rtl", { check = true, submenu = true } = {}) => {
      const host = document.createElement("div");

      host.dir = dir;
      host.style.width = "240px";
      host.innerHTML = `
        <div class="rp-menu-item" data-has-submenu="${submenu}">
          ${check ? '<span class="rp-menu-item__indicator" data-slot="check"></span>' : ""}
          <span data-slot="label">Share</span>
          ${submenu ? '<span class="rp-menu-item__indicator rp-menu-item__indicator--submenu" data-slot="chevron"></span>' : ""}
        </div>`;
      document.body.appendChild(host);
      probes.push(host);

      const box = (slot: string) =>
        host.querySelector<HTMLElement>(`[data-slot="${slot}"]`)?.getBoundingClientRect();

      return { check: box("check"), chevron: box("chevron"), label: box("label")! };
    };

    it.each(["ltr", "rtl"] as const)(
      "keeps the checkmark, the label and the chevron apart on a row with all three (%s)",
      (dir) => {
        const { check, chevron, label } = row(dir);
        const [start, end] = dir === "ltr" ? [check!, chevron!] : [chevron!, check!];

        // In reading order: checkmark, label, chevron, with none of them overlapping.
        expect(start.right).toBeLessThanOrEqual(label.left);
        expect(label.right).toBeLessThanOrEqual(end.left);
        expect(dir === "ltr" ? check!.left : check!.right).toBeCloseTo(
          dir === "ltr" ? label.left - 20 : label.right + 20,
          0,
        );
      },
    );

    it("gives a row with only a chevron the base start padding, and the chevron the end", () => {
      const { chevron, label } = row("ltr", { check: false });
      const plain = row("ltr", { check: false, submenu: false });

      expect(label.left).toBe(plain.label.left);
      expect(chevron!.left).toBeGreaterThan(label.right);
    });
  });

  /*
   * An unbroken word wider than the item - a URL, a file name - in each layout the item has: the
   * one-line row with an icon beside the label, the two-line grid a direct description switches
   * it to, and a caller's own box holding the label over a description.
   */
  describe("a label longer than the item", () => {
    const WORD = "https://example.com/an/address/with/nowhere/to/break/it";

    const item = (inner: string) => {
      const host = document.createElement("div");

      host.style.width = "240px";
      host.innerHTML = `<div class="rp-menu-item">${inner}</div>`;
      document.body.appendChild(host);
      probes.push(host);

      const root = host.firstElementChild as HTMLElement;
      const label = root.querySelector<HTMLElement>('[data-slot="label"]')!;
      const contentRight =
        root.getBoundingClientRect().right - parseFloat(getComputedStyle(root).paddingRight);

      return { contentRight, label, root };
    };

    it("wraps beside an icon, which keeps its size", () => {
      const { contentRight, label, root } = item(
        `<svg width="16" height="16"></svg><span data-slot="label">${WORD}</span>`,
      );

      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(contentRight + 0.5);
      // More than one line tall, so the word broke rather than being clipped.
      expect(label.offsetHeight).toBeGreaterThan(24);
      expect(root.querySelector("svg")!.getBoundingClientRect().width).toBe(16);
    });

    it("wraps in the two-line layout", () => {
      const { contentRight, label } = item(
        `<span data-slot="label">${WORD}</span><span data-slot="description">Details</span>`,
      );

      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(contentRight + 0.5);
    });

    it("wraps inside a box of the caller's", () => {
      const { contentRight, label } = item(
        `<svg width="16" height="16"></svg><div style="display: flex; flex-direction: column"><span data-slot="label">${WORD}</span><span data-slot="description">Details</span></div>`,
      );

      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(contentRight + 0.5);
    });
  });
});
