import { afterEach, describe, expect, it } from "vitest";

// Every bundled palette, because each one mixes its lines from a foreground of its own.
import "../../../styles/themes/all.css";

/**
 * The frame a card, an alert and a table share, and the lines drawn between things.
 *
 * Each stylesheet writes the frame out for itself, because each is a public import that stands on
 * its own, so this is what holds the three together. The lines are held to being visible: in the
 * dark half they once sat at 1.06:1 against the page, which is a rule nobody can see.
 */

const FRAMES = [
  "rp-alert",
  "rp-card rp-card--default",
  "rp-card rp-card--secondary",
  "rp-table-root rp-table-root--primary",
] as const;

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

const frame = (className: string, theme?: string, scheme?: string) =>
  getComputedStyle(mount(`<div class="${className}"></div>`, theme, scheme).firstElementChild!);

describe.each(FRAMES)("the frame of .%s", (name) => {
  it("stands one step outside the corner of what it holds under the default theme", () => {
    expect(frame(name).borderRadius).toBe("10px");
  });

  it.each([
    ["hero", "24px"],
    ["uber", "12px"],
  ])("keeps the component corner of %s", (theme, radius) => {
    expect(frame(name, theme).borderRadius).toBe(radius);
  });

  it.each([
    ["light", "rgba(0, 0, 0, 0.08) 0px 0px 0px 1px"],
    ["dark", "rgba(255, 255, 255, 0.12) 0px 0px 0px 1px"],
  ])("draws its hairline in %s", (scheme, line) => {
    expect(frame(name, "default", scheme).boxShadow).toContain(line);
  });
});

describe("a card", () => {
  it("reads its title over its content, and keeps its actions apart", () => {
    const host = mount(
      `<div class="rp-card" style="font-size: 16px"><h3 class="rp-card__title">Title</h3
        ><div class="rp-card__content">Body</div><div class="rp-card__footer"></div></div>`,
    );
    const size = (part: string) =>
      Number.parseFloat(getComputedStyle(host.querySelector(`.rp-card__${part}`)!).fontSize);

    expect(size("title")).toBeGreaterThan(size("content"));
    expect(getComputedStyle(host.querySelector(".rp-card__footer")!).columnGap).toBe("8px");
  });

  it("claims no edge when it is transparent", () => {
    expect(frame("rp-card rp-card--transparent").boxShadow).not.toContain("1px");
  });
});

const luminance = (rgb: readonly number[]) =>
  rgb
    .map((channel) => {
      const ratio = channel / 255;

      return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
    })
    .reduce((total, channel, index) => total + [0.2126, 0.7152, 0.0722][index]! * channel, 0);

/** A line laid over a surface, against that surface bare. It is an alpha, so it has to be laid. */
const contrastOver = (host: HTMLElement, surface: string, line: string) => {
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
  const lined = read([surface, line]);

  return (Math.max(bare, lined) + 0.05) / (Math.min(bare, lined) + 0.05);
};

describe.each(THEMES)("the lines of %s", (theme) => {
  it.each([
    ["light", "--rp-surface"],
    ["light", "--rp-background"],
    ["dark", "--rp-surface"],
    ["dark", "--rp-background"],
  ])("can be seen in %s over %s", (scheme, surface) => {
    const host = mount("", theme, scheme);

    // Decoration rather than a control, so 1.4.11 sets no floor. This is the light half's own
    // strength, which the dark half is held to.
    expect(contrastOver(host, surface, "--rp-separator")).toBeGreaterThanOrEqual(1.25);
    expect(contrastOver(host, surface, "--rp-border")).toBeGreaterThanOrEqual(1.3);
  });
});
