import { renderVapor } from "@ropav/testing/helpers/vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import { SheetNestedRoot } from "@/components/sheet";
import { useOverlayTriggerState } from "@/composables/use-overlay-trigger-state";

import { withScope } from "../../harness/scope";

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

  it("places a marker for each snap point, the first marked as where it opens", async () => {
    render({ defaultOpen: true, snapPoints: [148, "40%"] });
    await settle();

    const markers = [...document.body.querySelectorAll<HTMLElement>("[data-sheet-detent]")];

    expect(slot("sheet-content")).toHaveAttribute("data-snap-points", "true");
    // A number is pixels; any other length is used as written, a percentage being of the sheet.
    expect(markers.map((marker) => marker.style.top)).toEqual(["148px", "40%"]);
    expect(markers.map((marker) => marker.hasAttribute("data-sheet-initial"))).toEqual([
      true,
      false,
    ]);
    expect(markers[0]!.parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("measures each point in from the edge the sheet rests against", async () => {
    render({ defaultOpen: true, placement: "right", snapPoints: [120] });
    await settle();

    const marker = document.body.querySelector<HTMLElement>("[data-sheet-detent]")!;

    // Leaving by the right, the sheet's leading edge is its left one.
    expect(marker.style.left).toBe("120px");
    expect(marker.style.scrollSnapAlign).toBe("start");
  });

  it("has no snap markers without snap points", async () => {
    render({ defaultOpen: true });
    await settle();

    expect(document.body.querySelector("[data-sheet-detent]")).toBeNull();
    expect(slot("sheet-content")).not.toHaveAttribute("data-snap-points");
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
  it("follows an open state held outside, and reports back to it", async () => {
    const [state, dispose] = withScope(() => useOverlayTriggerState());

    try {
      render({ state });
      await settle();

      expect(slot("sheet-dialog")).toBeNull();

      state.open();
      await settle();

      expect(slot("sheet-dialog")).not.toBeNull();

      press(slot("sheet-close-trigger")!);
      await settle();

      expect(state.isOpen.value).toBe(false);

      press(document.body.querySelector('[data-slot="sheet-trigger"]')!);
      await settle();

      expect(state.isOpen.value).toBe(true);
    } finally {
      dispose();
    }
  });

  it("refuses to render a nested root outside another sheet", () => {
    expect(() => renderVapor(SheetNestedRoot)).toThrow(
      "`SheetNestedRoot` must be placed inside another sheet.",
    );
  });
});
