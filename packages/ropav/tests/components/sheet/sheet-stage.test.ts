import { describe, expect, it } from "vitest";

import { getSwipeConfig } from "@/components/sheet/sheet-stage";
import {
  nearestSheetSnap,
  sheetDismissTarget,
  sheetReleaseEase,
} from "@/components/sheet/use-sheet-handle-drag";

describe("the swipe geometry", () => {
  it.each([
    ["bottom", { after: true, axis: "y", before: false, enteredScroll: 100, viewRange: "entry" }],
    ["right", { after: true, axis: "x", before: false, enteredScroll: 100, viewRange: "entry" }],
    ["top", { after: false, axis: "y", before: true, enteredScroll: 0, viewRange: "exit" }],
    ["left", { after: false, axis: "x", before: true, enteredScroll: 0, viewRange: "exit" }],
  ] as const)("rests a %s sheet where it can be swiped out by its own edge", (placement, want) => {
    expect(getSwipeConfig(placement)).toMatchObject({ ...want, maxScroll: 100 });
  });

  it("runs the view timeline from exited to entered whichever edge it leaves by", () => {
    expect(getSwipeConfig("bottom").viewDirection).toBe("normal");
    expect(getSwipeConfig("top").viewDirection).toBe("reverse");
  });
});

describe("a released handle", () => {
  const base = {
    current: 900,
    elapsed: 1000,
    extent: 1000,
    isDismissable: true,
    placement: "bottom" as const,
    rest: 1000,
    size: 400,
    travel: 0,
    viewport: 1000,
  };

  it("sends a sheet dragged a quarter of its height out by its own edge", () => {
    expect(sheetDismissTarget({ ...base, current: 1000 - 100, travel: 100 })).toBe(0);
  });

  it("brings a sheet dragged less than that back to rest", () => {
    expect(sheetDismissTarget({ ...base, current: 1000 - 60, travel: 60 })).toBe(1000);
  });

  it("sends a flicked sheet out whatever the distance", () => {
    expect(sheetDismissTarget({ ...base, current: 990, elapsed: 20, travel: 10 })).toBe(0);
  });

  it("sends a top sheet out at the far end", () => {
    expect(
      sheetDismissTarget({ ...base, current: 100, placement: "top", rest: 0, travel: -100 }),
    ).toBe(1000);
  });

  it("brings back a sheet that cannot be dismissed, and one dragged the other way", () => {
    expect(sheetDismissTarget({ ...base, current: 0, isDismissable: false, travel: 900 })).toBe(
      1000,
    );
    expect(sheetDismissTarget({ ...base, current: 1000, travel: -200 })).toBe(1000);
  });

  it("lands on the nearest snap position, or the next one along a flick", () => {
    expect(nearestSheetSnap([0, 300, 1000], 400, 0)).toBe(300);
    expect(nearestSheetSnap([0, 300, 1000], 400, 1)).toBe(300);
    expect(nearestSheetSnap([0, 300, 1000], 400, -1)).toBe(1000);
    expect(nearestSheetSnap([], 400, 0)).toBeNull();
  });

  it("eases along the sheet's curve, starting and ending where it should", () => {
    expect(sheetReleaseEase(0)).toBe(0);
    expect(sheetReleaseEase(1)).toBe(1);
    // A fast start: past half way by a quarter of the time.
    expect(sheetReleaseEase(0.25)).toBeGreaterThan(0.5);
  });
});
