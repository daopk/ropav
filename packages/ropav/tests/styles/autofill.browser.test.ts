import { afterEach, describe, expect, it } from "vitest";

/**
 * The autofill cover paints the fill the field is showing.
 *
 * A browser paints an autofilled control with a background of its own, over the author's and with
 * no way to say otherwise, so each text field lays its fill back over it with a 1000px inset
 * shadow. The colour of that shadow is the whole fix: it used to be `transparent`, which let the
 * user agent's paint through, and the group-level highlight that replaced it painted the primary
 * fill on a `--secondary` field.
 *
 * `:autofill` is a state no markup can put an element in, so this cannot watch the cover paint.
 * What it can hold is the two halves the cover is made of: that the autofill rule names a fill
 * property, and that the property is, in every variant and state, the colour the field paints.
 * A misspelt name, or a state that paints one fill and names another, fails here.
 */

type Field = {
  /** The variant modifier, on the element that carries it. */
  secondary: { cls: string; on: string };
  html: string;
  name: string;
  /** The element whose `background-color` is the fill. */
  paint: string;
  /** The control the user agent paints, which the autofill rule is written on. */
  control: string;
  /** Where the autofill rule sits, as the chain of selectors that nest it. */
  owner: string[];
  /**
   * The element the `data-*` states go on, and the attribute that swaps its fill for its other one:
   * the focus fill for most, which the search field shows when it is invalid rather than focused.
   */
  stateHost: string;
  swap: string;
};

const fields: Field[] = [
  {
    control: ".rp-input",
    html: `<input class="rp-input" />`,
    name: "the input",
    owner: [".rp-input"],
    paint: ".rp-input",
    secondary: { cls: "rp-input--secondary", on: ".rp-input" },
    stateHost: ".rp-input",
    swap: "data-focused",
  },
  {
    control: ".rp-textarea",
    html: `<textarea class="rp-textarea"></textarea>`,
    name: "the textarea",
    owner: [".rp-textarea"],
    paint: ".rp-textarea",
    secondary: { cls: "rp-textarea--secondary", on: ".rp-textarea" },
    stateHost: ".rp-textarea",
    swap: "data-focused",
  },
  {
    // The combo box restates the input's focus, so it has a cover of its own to keep in step.
    control: ".rp-input",
    html: `<div class="rp-combo-box"><input class="rp-input" data-slot="input" /></div>`,
    name: "the combo box's input",
    // CSSOM hands a nested rule back with its `&`.
    owner: [".rp-combo-box", '& [data-slot="input"]'],
    paint: ".rp-input",
    secondary: { cls: "rp-input--secondary", on: ".rp-input" },
    stateHost: ".rp-input",
    swap: "data-focus",
  },
  {
    control: ".rp-input-group__input",
    html: `<div class="rp-input-group"><span data-slot="input-group-prefix"></span><input class="rp-input-group__input" data-slot="input-group-input" /></div>`,
    name: "the input group",
    owner: [".rp-input-group__input"],
    paint: ".rp-input-group",
    secondary: { cls: "rp-input-group--secondary", on: ".rp-input-group" },
    stateHost: ".rp-input-group",
    swap: "data-focus-within",
  },
  {
    control: ".rp-search-field__input",
    html: `<div class="rp-search-field"><div class="rp-search-field__group"><input class="rp-search-field__input" data-slot="search-field-input" /></div></div>`,
    name: "the search field",
    owner: [".rp-search-field__input"],
    paint: ".rp-search-field__group",
    secondary: { cls: "rp-search-field--secondary", on: ".rp-search-field" },
    stateHost: ".rp-search-field__group",
    swap: "data-invalid",
  },
  {
    control: ".rp-number-field__input",
    html: `<div class="rp-number-field__group"><input class="rp-number-field__input" data-slot="number-field-input" /></div>`,
    name: "the number field",
    owner: [".rp-number-field__input"],
    paint: ".rp-number-field__group",
    secondary: { cls: "rp-number-field--secondary", on: ".rp-number-field__group" },
    stateHost: ".rp-number-field__group",
    swap: "data-focus-within",
  },
];

/** Every style rule in the document, with the selectors of the rules it is nested in. */
const styleRules = () => {
  const found: { chain: string[]; rule: CSSStyleRule }[] = [];

  const walk = (rules: CSSRuleList, chain: string[]) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        found.push({ chain, rule });
        walk(rule.cssRules, [...chain, rule.selectorText]);
      } else if ("cssRules" in rule) {
        walk((rule as CSSGroupingRule).cssRules, chain);
      }
    }
  };

  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, []);
    } catch {
      // A cross-origin sheet cannot be read, and holds nothing of ours.
    }
  }

  return found;
};

const autofillRule = (owner: string[]) =>
  styleRules().find(
    ({ chain, rule }) =>
      rule.selectorText.includes(":-webkit-autofill") &&
      chain.length === owner.length &&
      chain.every((selector, index) => selector === owner[index]),
  )?.rule;

const roots: HTMLElement[] = [];

const mount = (html: string) => {
  const root = document.createElement("div");

  root.innerHTML = html;
  document.body.appendChild(root);
  roots.push(root);

  return root;
};

/** What a colour expression resolves to, read the way the browser resolves it for a component. */
const resolve = (value: string) => {
  const probe = mount(`<div></div>`).firstElementChild as HTMLElement;

  probe.style.color = value;

  return getComputedStyle(probe).color;
};

afterEach(() => {
  for (const root of roots.splice(0)) root.remove();
});

describe.each(fields)("$name", (field) => {
  it("covers the autofill paint with a fill property, beneath the field's own shadows", () => {
    const rule = autofillRule(field.owner);

    expect(rule, "no autofill rule where expected").toBeDefined();

    const shadow = rule!.style.getPropertyValue("box-shadow");
    const layers = shadow.split(/,(?![^(]*\))/).map((layer) => layer.trim());
    const cover = layers.at(-1)!;

    // Last, so the field's inset edge is drawn over it rather than painted out.
    expect(cover).toMatch(/^0 0 0 1000px var\(--[a-z-]+-bg-current\) inset$/);
    // Not `transparent`, which let the user agent's paint through.
    expect(shadow).not.toContain("transparent");
  });

  const states = [
    { attr: null, label: "at rest" },
    { attr: "data-hovered", label: "hovered" },
    { attr: field.swap, label: "in its other fill" },
  ];

  describe.each([false, true])("secondary: %s", (secondary) => {
    it.each(states)("names the fill it paints $label", ({ attr }) => {
      const root = mount(field.html);

      if (secondary) root.querySelector(field.secondary.on)!.classList.add(field.secondary.cls);
      if (attr) root.querySelector(field.stateHost)!.setAttribute(attr, "true");

      const name = /1000px var\((--[a-z-]+)\)/.exec(
        autofillRule(field.owner)!.style.getPropertyValue("box-shadow"),
      )![1]!;
      const named = getComputedStyle(root.querySelector(field.control)!).getPropertyValue(name);

      expect(named, `${name} is not set on the control`).not.toBe("");
      expect(resolve(named)).toBe(
        getComputedStyle(root.querySelector(field.paint)!).backgroundColor,
      );
    });
  });
});

/*
 * The group-level highlight painted the focus fill and border on the whole shell whenever the
 * control inside was autofilled - the primary fill on a secondary field, and a focus border on a
 * field nobody had focused.
 */
it("lifts no autofill highlight onto a field's group", () => {
  const lifted = styleRules().filter(({ rule }) => /:has\([^)]*autofill/.test(rule.selectorText));

  expect(lifted.map(({ rule }) => rule.selectorText)).toEqual([]);
});
