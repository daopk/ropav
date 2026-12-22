import { afterEach, describe, expect, it } from "vitest";

// Opt-in like every bundled palette, so the suite imports the ones it reads.
import "../../../styles/themes/hero.css";
import "../../../styles/themes/uber.css";

/**
 * The frame every popover-level overlay is drawn in.
 *
 * Nine stylesheets write it out for themselves, because each `components/*.css` is a public import
 * that has to stand on its own. This is what holds the copies together: one corner, one edge, and
 * a text colour that is the overlay's rather than whatever the page around it happens to set.
 */

const FRAMES = [
  "rp-autocomplete__popover",
  "rp-color-picker__popover",
  "rp-combo-box__popover",
  "rp-date-picker__popover",
  "rp-date-range-picker__popover",
  "rp-dropdown__popover",
  "rp-popover",
  "rp-select__popover",
  "rp-tooltip",
] as const;

const hosts: HTMLElement[] = [];

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

const mount = (html: string, theme?: string) => {
  const host = document.createElement("div");

  if (theme) host.dataset["theme"] = theme;
  host.innerHTML = html;
  document.body.append(host);
  hosts.push(host);

  return host.firstElementChild as HTMLElement;
};

/** A colour the way computed style spells it, so a token can be compared with what was painted. */
const resolved = (color: string) =>
  getComputedStyle(mount(`<i style="color: ${color}"></i>`)).color;

describe.each(FRAMES)("the frame of .%s", (name) => {
  it("runs parallel to the rows inside it under the default theme", () => {
    // 6px on a row, and the 4px of padding between the row and the frame.
    expect(getComputedStyle(mount(`<div class="${name}"></div>`)).borderRadius).toBe("10px");
  });

  it.each([
    ["hero", "24px"],
    ["uber", "12px"],
  ])("keeps the component corner of %s", (theme, radius) => {
    // The default's value sits on `:root` and would inherit, had the palette not declared its own.
    expect(getComputedStyle(mount(`<div class="${name}"></div>`, theme)).borderRadius).toBe(radius);
  });

  it("draws a hairline, so it has an edge over a surface of its own colour", () => {
    expect(getComputedStyle(mount(`<div class="${name}"></div>`)).boxShadow).toContain(
      "rgba(0, 0, 0, 0.1) 0px 0px 0px 1px",
    );
  });

  it("sets its own text colour rather than taking the page's", () => {
    const outer = mount(`<div style="color: rgb(255, 0, 0)"><div class="${name}"></div></div>`);

    expect(getComputedStyle(outer.firstElementChild!).color).toBe(
      resolved("var(--rp-overlay-foreground)"),
    );
  });
});

describe.each(["rp-menu-item", "rp-list-box-item"])("the focus ring of .%s", (name) => {
  it("stays inside the row, clear of its neighbours and of the frame", () => {
    const row = mount(`<div class="${name}" data-focus-visible="true"></div>`);
    const ring = getComputedStyle(row).boxShadow;

    expect(ring).toContain("0px 0px 0px 2px inset");
    // Nothing with any reach is left pointing outwards.
    expect(ring).not.toMatch(/0px 0px 0px [1-9]\d*px(?! inset)/);
  });
});
