import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it } from "vitest";
import { cdp, userEvent } from "vitest/browser";

import NestedFixture from "./nested-fixtures.vue";

/**
 * Sheets opened from inside sheets. Run in Chromium with the suite, and in WebKit through
 * `vitest.webkit.config.ts`, since the step back rides on view timelines.
 */

const mounted: { unmount: () => void }[] = [];

const render = (props: Record<string, unknown> = {}) => {
  const result = renderVapor(NestedFixture, { props });

  mounted.push(result);

  return result;
};

const all = (name: string) => [
  ...document.body.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];

const dialog = (name: string) =>
  document.body.querySelector<HTMLElement>(`[data-testid="${name}-dialog"]`);

const panel = (name: string) => dialog(name)?.closest<HTMLElement>('[data-slot="sheet-content"]');

const overlay = (name: string) =>
  dialog(name)?.closest<HTMLElement>('[data-slot="sheet-overlay"]') ?? null;

const button = (text: string) =>
  [...document.body.querySelectorAll<HTMLElement>("button")].find(
    (candidate) => candidate.textContent?.trim() === text,
  )!;

const openSheet = async (trigger: string, name: string) => {
  await userEvent.click(button(trigger));
  await expect.poll(() => overlay(name), { timeout: 3000 }).not.toBeNull();
  await expect.poll(() => overlay(name)!.dataset["entering"], { timeout: 3000 }).toBe(undefined);
  // The step back follows the scroll that brought this one in, so it is done once that has come
  // to rest: the same position for a few frames in a row.
  const scroller = overlay(name)!.querySelector<HTMLElement>('[data-slot="sheet-scroller"]')!;
  let last = -1;
  let same = 0;

  await expect
    .poll(
      () => {
        same = scroller.scrollTop === last ? same + 1 : 0;
        last = scroller.scrollTop;

        return same >= 3;
      },
      { interval: 16, timeout: 3000 },
    )
    .toBe(true);
};

const width = (name: string) => dialog(name)!.getBoundingClientRect().width;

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

describe("Sheet nesting (browser)", () => {
  it("stacks a sheet opened from another, and dims the page only once", async () => {
    render();
    await openSheet("Open parent", "parent");
    await openSheet("Open child", "child");

    expect(overlay("parent")).toHaveAttribute("data-stack-index", "0");
    expect(overlay("child")).toHaveAttribute("data-stack-index", "1");
    expect(panel("parent")).toHaveAttribute("data-has-descendants", "true");
    expect(panel("child")).not.toHaveAttribute("data-has-descendants");

    const [parentDim, childDim] = all("sheet-backdrop");

    expect(getComputedStyle(parentDim!).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(getComputedStyle(childDim!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });

  it("steps the sheet below back while one is open above it, and forward once it goes", async () => {
    render();
    await openSheet("Open parent", "parent");

    const alone = width("parent");

    await openSheet("Open child", "child");

    const behind = width("parent");

    expect(behind).toBeLessThan(alone - 4);

    await openSheet("Open grandchild", "grandchild");

    // Two above it: it steps back twice.
    expect(width("parent")).toBeLessThan(behind - 4);
    expect(width("child")).toBeLessThan(width("grandchild"));

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => overlay("grandchild"), { timeout: 3000 }).toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => overlay("child"), { timeout: 3000 }).toBeNull();

    expect(panel("parent")).not.toHaveAttribute("data-has-descendants");
    expect(width("parent")).toBeCloseTo(alone, 0);
  });

  it("closes only the top sheet on Escape, and hands focus back inside the one below", async () => {
    render();
    await openSheet("Open parent", "parent");
    await openSheet("Open child", "child");

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => overlay("child"), { timeout: 3000 }).toBeNull();

    expect(overlay("parent")).not.toBeNull();
    expect(document.activeElement).toBe(button("Open child"));
    expect(dialog("parent")!.contains(document.activeElement)).toBe(true);
  });

  it("leaves the sheet below open when the one above is swiped away", async () => {
    render();
    await openSheet("Open parent", "parent");

    const alone = width("parent");

    await openSheet("Open child", "child");

    const scroller = overlay("child")!.querySelector<HTMLElement>('[data-slot="sheet-scroller"]')!;

    scroller.scrollTo({ behavior: "smooth", top: 0 });
    await expect.poll(() => overlay("child"), { timeout: 3000 }).toBeNull();

    expect(overlay("parent")).not.toBeNull();
    expect(width("parent")).toBeCloseTo(alone, 0);
  });

  it("closes a sheet from inside, with the one below still open", async () => {
    render();
    await openSheet("Open parent", "parent");
    await openSheet("Open child", "child");

    await userEvent.click(button("Close child"));
    await expect.poll(() => overlay("child"), { timeout: 3000 }).toBeNull();

    expect(overlay("parent")).not.toBeNull();
  });

  it("hands a right-to-left page's direction to a sheet opened from another", async () => {
    document.documentElement.dir = "rtl";

    try {
      render();
      await openSheet("Open parent", "parent");
      await openSheet("Open child", "child");

      expect(getComputedStyle(dialog("parent")!).direction).toBe("rtl");
      expect(getComputedStyle(dialog("child")!).direction).toBe("rtl");
    } finally {
      document.documentElement.dir = "";
    }
  });

  // Emulating the media query needs the DevTools protocol, which only Chromium has here.
  it.skipIf(!navigator.userAgent.includes("Chrome"))(
    "does not step back under reduced motion",
    async () => {
      await cdp().send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-motion", value: "reduce" }],
      });

      try {
        render();
        await openSheet("Open parent", "parent");

        const alone = width("parent");

        await openSheet("Open child", "child");

        expect(width("parent")).toBeCloseTo(alone, 0);
      } finally {
        await cdp().send("Emulation.setEmulatedMedia", { features: [] });
      }
    },
  );
});
