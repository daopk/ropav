/**
 * The name a rule was keyed by before its selector was rewritten.
 *
 * The golden joins two runs by `id`, and `id` is built from the selector — so rewriting a
 * selector retires one case and introduces another, and the report says a rule vanished and an
 * unrelated one appeared in its place. That is the failure `README.md` warns about: a page of
 * `+` and `-` with no `|` among them, nothing to read but whether the count looks plausible.
 * A rename is the change that most needs the golden and least survives it.
 *
 * An entry here says the two are one rule. The key is the selector as CSSOM reports it today; the
 * value is the selector the frozen baseline was keyed by. Only the id is substituted — `selector`
 * stays as the sheet declares it, so the case goes on building the element the rule matches and
 * measuring what it paints. That is the whole point: what a rule is called becomes a label, and
 * the comparison is left holding the values.
 *
 * The key has to be spelled the way CSSOM hands it back rather than the way the file writes it —
 * `[data-variant="soft"]`, quoted and double-quoted, whatever the source used. An entry naming a
 * selector no rule declares would be a no-op, and a silent one; `coverage.browser.test.ts` fails
 * on it instead.
 */
export type Renamed = Record<string, string>;

/** A codemod that renames selectors writes its map here; entries above it are written by hand. */
export const RENAMED: Renamed = {
  // Weightier rather than moved: the clear button's size now outweighs `.rp-close-button` in any
  // file order. Same declarations, same element.
  ".rp-search-field .rp-search-field__clear-button": ".rp-search-field__clear-button",

  // The rule did not move, it narrowed: the resize cursor now excludes the disabled rail rather
  // than outweighing it. Same declaration, same element measured — only the name is longer.
  '.rp-sidebar__rail--resizable:not([data-disabled="true"])': ".rp-sidebar__rail--resizable",

  // Narrowed rather than moved: a stacked toast wears the front one's height only while the stack
  // is closed, since opening it is precisely giving each toast its own height back.
  '.rp-toast:not([data-frontmost="true"]):not([data-expanded="true"])':
    '.rp-toast:not([data-frontmost="true"])',

  // Narrowed rather than moved: a row with a checkmark and a submenu kept the chevron's padding
  // and lost the checkmark's, so each rule now names the indicator it makes room for. The
  // values carry over unchanged.
  ":is(.rp-menu-item):has(.rp-menu-item__indicator:not(.rp-menu-item__indicator--submenu))":
    ":is(.rp-menu-item):has(.rp-menu-item__indicator)",
  ':is(.rp-menu-item)[data-has-submenu="true"]:has(.rp-menu-item__indicator--submenu)':
    ':is(.rp-menu-item)[data-has-submenu="true"]:has(.rp-menu-item__indicator)',

  // Widened rather than moved: the scroll-driven fade reuses the mask, so automatic mode joins the
  // edges that turn it on. Same declarations, and the first alternative builds the same element.
  ':is(.rp-scroll-shadow--fade.rp-scroll-shadow--horizontal):where([data-left-scroll="true"], [data-right-scroll="true"], [data-left-right-scroll="true"], [data-scroll-shadow-mode="auto"])':
    ':is(.rp-scroll-shadow--fade.rp-scroll-shadow--horizontal):where([data-left-scroll="true"], [data-right-scroll="true"], [data-left-right-scroll="true"])',
  ':is(.rp-scroll-shadow--fade.rp-scroll-shadow--vertical):where([data-top-scroll="true"], [data-bottom-scroll="true"], [data-top-bottom-scroll="true"], [data-scroll-shadow-mode="auto"])':
    ':is(.rp-scroll-shadow--fade.rp-scroll-shadow--vertical):where([data-top-scroll="true"], [data-bottom-scroll="true"], [data-top-bottom-scroll="true"])',
  // The same weighting, reaching the icon nested inside that rule.
  ':is(.rp-search-field .rp-search-field__clear-button) [data-slot="close-button-icon"]':
    ':is(.rp-search-field__clear-button) [data-slot="close-button-icon"]',

  // Narrowed rather than moved: the trigger's hover fill now stands down while the clear button
  // inside it is the thing being hovered, so the two do not both light up. Same declarations.
  ':is(.rp-select__trigger):hover:not(:has(.rp-select__clear-button:hover)), :is(.rp-select__trigger)[data-hovered="true"]:not(:has(.rp-select__clear-button:hover))':
    ':is(.rp-select__trigger):hover, :is(.rp-select__trigger)[data-hovered="true"]',

  // The same narrowing, reaching the close button nested inside that rule.
  ':is(.rp-toast:not([data-frontmost="true"]):not([data-expanded="true"])) .rp-toast__close-button':
    ':is(.rp-toast:not([data-frontmost="true"])) .rp-toast__close-button',

  // Narrowed rather than moved: the thumb left the rule it shared with the fill, since its cross
  // size now follows the knob as well as the bar. The fill keeps the same declaration, and the
  // first alternative builds the same fill it did.
  ':is(:is(.rp-slider)[data-orientation="horizontal"]) .rp-slider__fill':
    ':is(:is(.rp-slider)[data-orientation="horizontal"]) .rp-slider__fill, :is(:is(.rp-slider)[data-orientation="horizontal"]) .rp-slider__thumb',
  ':is(:is(.rp-slider)[data-orientation="vertical"]) .rp-slider__fill':
    ':is(:is(.rp-slider)[data-orientation="vertical"]) .rp-slider__fill, :is(:is(.rp-slider)[data-orientation="vertical"]) .rp-slider__thumb',

  // Lighter rather than moved: the toggle went into `:where()`, so each toggle's own indent on its
  // error outweighs this rule's `padding` in either import order. Same declarations, and the first
  // alternative builds the same `.rp-checkbox > .rp-field-error` it did.
  ':where(.rp-checkbox, .rp-switch, .rp-radio) > .rp-field-error, :where(.rp-checkbox, .rp-switch, .rp-radio) > [data-slot="field-error"]':
    '.rp-checkbox > .rp-field-error, .rp-checkbox > [data-slot="field-error"], .rp-switch > .rp-field-error, .rp-switch > [data-slot="field-error"], .rp-radio > .rp-field-error, .rp-radio > [data-slot="field-error"]',
};
