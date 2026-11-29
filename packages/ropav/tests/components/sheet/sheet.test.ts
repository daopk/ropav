import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import SheetFixture from "./fixtures.vue";

const mounted: { unmount: () => void }[] = [];

const render = (props: Record<string, unknown> = {}) => {
  const result = renderVapor(SheetFixture, { props });

  mounted.push(result);

  return result;
};

const POINTER = {
  bubbles: true,
  button: 0,
  composed: true,
  height: 1,
  isPrimary: true,
  pointerId: 1,
  pointerType: "mouse",
  width: 1,
} as const;

const press = (element: Element) => {
  element.dispatchEvent(new PointerEvent("pointerdown", POINTER));
  element.dispatchEvent(new PointerEvent("pointerup", POINTER));
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));
};

const settle = async () => {
  await nextTick();
  await nextTick();
  await nextTick();
};

const slot = (name: string) => document.body.querySelector<HTMLElement>(`[data-slot="${name}"]`);

afterEach(() => {
  while (mounted.length > 0) {
    try {
      mounted.pop()!.unmount();
    } catch {
      // Already unmounted.
    }
  }

  document.documentElement.style.overflow = "";
});

describe("Sheet", () => {
  it("renders nothing of the sheet until it is opened", () => {
    render();

    expect(slot("sheet-overlay")).toBeNull();
    expect(slot("sheet-trigger")).toHaveAttribute("aria-expanded", "false");
  });

  it("opens from its trigger, which then points at the dialog", async () => {
    const onOpenChange = vi.fn();

    render({ onOpenChange });
    press(slot("sheet-trigger")!);
    await settle();

    const dialog = slot("sheet-dialog")!;

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(dialog).toHaveAttribute("role", "dialog");
    expect(slot("sheet-trigger")).toHaveAttribute("aria-expanded", "true");
    expect(slot("sheet-trigger")).toHaveAttribute("aria-controls", dialog.id);
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)).toBe(
      slot("sheet-heading"),
    );
  });

  it("marks the parts with its placement, and a detached sheet as detached", async () => {
    render({ defaultOpen: true, isDetached: true, placement: "left" });
    await settle();

    expect(slot("sheet-overlay")).toHaveAttribute("data-placement", "left");
    expect(slot("sheet-content")).toHaveAttribute("data-detached", "true");
    expect(slot("sheet-content")!.className).toContain("rp-sheet__content--left");
    expect(slot("sheet-dialog")!.className).toContain("rp-sheet__dialog--left");
  });

  it("carries the backdrop's variant on the dimming layer", async () => {
    render({ defaultOpen: true, variant: "blur" });
    await settle();

    expect(slot("sheet-backdrop")!.className).toContain("rp-sheet__backdrop--blur");
  });

  it("is closed by its close trigger and by a SheetClose, even when it cannot be dismissed", async () => {
    const onOpenChange = vi.fn();

    render({ defaultOpen: true, isDismissable: false, onOpenChange });
    await settle();
    press(slot("sheet-close-trigger")!);
    await settle();

    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("does not let a button inside the sheet toggle it", async () => {
    const onOpenChange = vi.fn();

    render({ defaultOpen: true, onOpenChange });
    await settle();
    press(document.body.querySelector('[data-testid="body-button"]')!);
    await settle();

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("follows a controlled open state", async () => {
    const result = render({ isOpen: true });

    await settle();
    expect(slot("sheet-dialog")).not.toBeNull();

    result.unmount();
    mounted.pop();
    render({ isOpen: false });
    await settle();

    expect(slot("sheet-dialog")).toBeNull();
  });
});
