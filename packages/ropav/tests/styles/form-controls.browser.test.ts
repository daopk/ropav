import { afterEach, describe, expect, it } from "vitest";

// Every bundled palette, because each one mixes the line from a foreground of its own.
import "../../../styles/themes/all.css";

/**
 * The small controls of a form, and the spacing that holds a form together.
 *
 * A checkbox, a radio and a switch are 16 to 20px across and carry no text of their own, so what
 * they are drawn with is all there is to find them by. These hold that line over 3:1, on a card
 * and on the page, in every palette - and hold each control to actually showing it.
 */

const THEMES = [
  "airbnb",
  "coinbase",
  "default",
  "discord",
  "hero",
  "lavender",
  "mint",
  "netflix",
  "rabbit",
  "sky",
  "spotify",
  "uber",
] as const;

const hosts: HTMLElement[] = [];

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

const mount = (html: string, theme = "default", scheme = "light") => {
  const host = document.createElement("div");

  host.dataset["theme"] = theme;
  host.className = scheme;
  host.innerHTML = html;
  document.body.append(host);
  hosts.push(host);

  return host;
};

const luminance = (rgb: readonly number[]) =>
  rgb
    .map((channel) => {
      const ratio = channel / 255;

      return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
    })
    .reduce((total, channel, index) => total + [0.2126, 0.7152, 0.0722][index]! * channel, 0);

/** The line laid over a surface, against that surface bare. It is an alpha, so it has to be laid. */
const contrastOver = (host: HTMLElement, surface: string) => {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const style = getComputedStyle(host);
  const read = (tokens: readonly string[]) => {
    for (const token of tokens) {
      context.fillStyle = style.getPropertyValue(token).trim();
      context.fillRect(0, 0, 1, 1);
    }

    return luminance([...context.getImageData(0, 0, 1, 1).data].slice(0, 3));
  };
  const bare = read([surface]);
  const lined = read([surface, "--rp-control-line"]);

  return (Math.max(bare, lined) + 0.05) / (Math.min(bare, lined) + 0.05);
};

describe.each(THEMES)("the control line in %s", (theme) => {
  it.each([
    ["light", "--rp-surface"],
    ["light", "--rp-background"],
    ["light", "--rp-field-background"],
    ["dark", "--rp-surface"],
    ["dark", "--rp-background"],
    ["dark", "--rp-field-background"],
  ])("clears 3:1 in %s over %s", (scheme, surface) => {
    expect(contrastOver(mount("", theme, scheme), surface)).toBeGreaterThanOrEqual(3);
  });
});

describe("the controls that wear it", () => {
  const RADIO = `
    <div class="rp-radio"><span class="rp-radio__control"
      ><span class="rp-radio__indicator"></span></span></div>`;

  it("leaves a radio's edge clear of the fill drawn inside it", () => {
    const host = mount(RADIO);
    const control = host.querySelector(".rp-radio__control")!;
    const fill = getComputedStyle(host.querySelector(".rp-radio__indicator")!, "::before");

    expect(getComputedStyle(control).boxShadow).toContain("0px 0px 0px 1px inset");
    // The edge is inset, so a fill as wide as the control is painted straight over it.
    expect(fill.width).toBe("14px");
    expect(fill.height).toBe("14px");
  });

  it("drops the edge once the accent draws the shape", () => {
    const radio = mount(RADIO.replace('class="rp-radio"', 'class="rp-radio" data-selected'));
    const checkbox = mount(
      `<div class="rp-checkbox" data-selected="true"><span class="rp-checkbox__control"></span></div>`,
    );

    for (const control of [
      radio.querySelector(".rp-radio__control")!,
      checkbox.querySelector(".rp-checkbox__control")!,
    ]) {
      // Transparent rather than gone: a line that is not there cannot fade with the fill.
      expect(getComputedStyle(control).boxShadow).toContain(
        "rgba(0, 0, 0, 0) 0px 0px 0px 1px inset",
      );
    }
  });

  it("draws a switch as a pill with a round thumb, in a theme with square corners as well", () => {
    const host = mount(
      `<div class="rp-switch"><span class="rp-switch__control"
        ><span class="rp-switch__thumb"></span></span></div>`,
      "netflix",
    );
    const track = host.querySelector<HTMLElement>(".rp-switch__control")!;
    const thumb = host.querySelector<HTMLElement>(".rp-switch__thumb")!;

    expect(Number.parseFloat(getComputedStyle(track).borderRadius)).toBeGreaterThanOrEqual(
      track.offsetHeight / 2,
    );
    expect(thumb.offsetWidth).toBe(thumb.offsetHeight);
  });
});

describe("a switch that is disabled", () => {
  it.each(["false", "true"])("keeps its thumb as solid as one in use, selected %s", (selected) => {
    const thumbOf = (disabled: string) =>
      getComputedStyle(
        mount(
          `<div class="rp-switch" data-disabled="${disabled}" data-selected="${selected}"
            ><span class="rp-switch__control"><span class="rp-switch__thumb"></span></span></div>`,
        ).querySelector(".rp-switch__thumb")!,
      );

    expect(thumbOf("true").backgroundColor).toBe(thumbOf("false").backgroundColor);
    expect(thumbOf("true").opacity).toBe("1");
  });
});

describe("the spacing of a form", () => {
  it("stands a legend clear of the first field", () => {
    const host = mount(
      `<fieldset class="rp-fieldset"><legend class="rp-fieldset__legend">Profile</legend
        ><div class="rp-fieldset__field_group">Name</div></fieldset>`,
    );
    const legend = host.querySelector("legend")!.getBoundingClientRect();
    const group = host.querySelector(".rp-fieldset__field_group")!.getBoundingClientRect();

    expect(group.top - legend.bottom).toBe(16);
  });

  it("starts an error where the description it replaces started", () => {
    const host = mount(
      `<div class="rp-textfield"><span class="rp-description" data-slot="description">Help</span
        ><span class="rp-field-error" data-visible>Wrong</span></div>`,
    );
    const inset = (selector: string) =>
      getComputedStyle(host.querySelector(selector)!).paddingInlineStart;

    expect(inset(".rp-field-error")).toBe(inset(".rp-description"));
  });
});
