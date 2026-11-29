import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitepress";

import { playgroundBlock } from "./markdown/playground-block.ts";
import { SITE } from "./scripts/shared.ts";
import { colorReplacements } from "./theme/playground/code-theme.ts";

/**
 * Puts the stored palette on `<html>` before the first paint, so a reader who chose one does
 * not watch the default flash past. Mirrors the appearance class VitePress restores itself.
 */
const STORYBOOK = "https://ropav-storybook.netlify.app";

const PALETTE_BOOT = `;(() => {
  try {
    const palette = localStorage.getItem("ropav-palette");

    if (palette) document.documentElement.dataset.theme = palette;
  } catch {}
})();`;

export default defineConfig({
  cleanUrls: true,
  description:
    "Accessible Vue components built with Vapor Mode — keyboard, focus and screen-reader behaviour included, themeable down to a single state.",
  head: [
    ["script", { id: "check-palette" }, PALETTE_BOOT],
    // Findable from any page, not only from the root a crawler happens to land on.
    ["link", { href: "/llms.txt", rel: "alternate", type: "text/plain" }],
  ],

  // One constant drives the build and the browser, so a repainted block matches its neighbours.
  markdown: { colorReplacements, config: playgroundBlock },
  // Absolute URLs in the generated sitemap, which is the one thing that needs the hostname.
  sitemap: { hostname: SITE },
  // The page glob excludes only what this names — nothing built-in keeps it out of `.vitepress`.
  srcExclude: ["**/README.md", ".vitepress/generated/**"],

  themeConfig: {
    nav: [
      { link: "/guide/", text: "Guide" },
      { link: "/components/", text: "Components" },
      { link: "/patterns/", text: "Patterns" },
      { link: "/theming/", text: "Theming" },
      { link: STORYBOOK, text: "Storybook" },
    ],
    sidebar: {
      /*
       * Grouped the way Storybook files them, and each page is named after the library's own
       * directory — so a slug is never a second name to keep in step with the first.
       */
      "/components/": [
        { items: [{ link: "/components/", text: "All components" }], text: "Overview" },
        {
          items: [
            { link: "/components/button", text: "Button" },
            { link: "/components/toggle-button", text: "ToggleButton" },
            { link: "/components/close-button", text: "CloseButton" },
            { link: "/components/button-group", text: "ButtonGroup" },
            { link: "/components/toggle-button-group", text: "ToggleButtonGroup" },
          ],
          text: "Buttons",
        },
        {
          items: [
            { link: "/components/textfield", text: "TextField" },
            { link: "/components/input", text: "Input" },
            { link: "/components/search-field", text: "SearchField" },
            { link: "/components/input-otp", text: "InputOTP" },
            { link: "/components/textarea", text: "TextArea" },
            { link: "/components/input-group", text: "InputGroup" },
            { link: "/components/number-field", text: "NumberField" },
            { link: "/components/checkbox", text: "Checkbox" },
            { link: "/components/switch", text: "Switch" },
            { link: "/components/radio-group", text: "RadioGroup" },
            { link: "/components/drop-zone", text: "DropZone" },
            { link: "/components/checkbox-group", text: "CheckboxGroup" },
            { link: "/components/fieldset", text: "Fieldset" },
          ],
          text: "Forms",
        },
        {
          items: [
            { link: "/components/select", text: "Select" },
            { link: "/components/combo-box", text: "ComboBox" },
            { link: "/components/autocomplete", text: "Autocomplete" },
            { link: "/components/date-picker", text: "DatePicker" },
            { link: "/components/date-range-picker", text: "DateRangePicker" },
            { link: "/components/date-field", text: "DateField" },
            { link: "/components/time-field", text: "TimeField" },
            { link: "/components/calendar", text: "Calendar" },
            { link: "/components/range-calendar", text: "RangeCalendar" },
          ],
          text: "Pickers",
        },
        {
          items: [
            { link: "/components/dropdown", text: "Dropdown" },
            { link: "/components/list-box", text: "ListBox" },
            { link: "/components/menu", text: "Menu" },
            { link: "/components/tag-group", text: "TagGroup" },
            { link: "/components/slider", text: "Slider" },
            { link: "/components/segmented-control", text: "SegmentedControl" },
            { link: "/components/switch-group", text: "SwitchGroup" },
          ],
          text: "Collections and controls",
        },
        {
          items: [
            { link: "/components/modal", text: "Modal" },
            { link: "/components/tooltip", text: "Tooltip" },
            { link: "/components/popover", text: "Popover" },
            { link: "/components/drawer", text: "Drawer" },
            { link: "/components/sheet", text: "Sheet" },
            { link: "/components/alert-dialog", text: "AlertDialog" },
          ],
          text: "Overlays",
        },
        {
          items: [
            { link: "/components/tabs", text: "Tabs" },
            { link: "/components/sidebar", text: "Sidebar" },
            { link: "/components/breadcrumbs", text: "Breadcrumbs" },
            { link: "/components/link", text: "Link" },
            { link: "/components/disclosure-group", text: "DisclosureGroup" },
            { link: "/components/disclosure", text: "Disclosure" },
            { link: "/components/accordion", text: "Accordion" },
            { link: "/components/pagination", text: "Pagination" },
          ],
          text: "Navigation",
        },
        {
          items: [
            { link: "/components/card", text: "Card" },
            { link: "/components/surface", text: "Surface" },
            { link: "/components/toolbar", text: "Toolbar" },
            { link: "/components/splitter", text: "Splitter" },
            { link: "/components/typography", text: "Typography" },
            { link: "/components/kbd", text: "Kbd" },
            { link: "/components/table", text: "Table" },
            { link: "/components/badge", text: "Badge" },
            { link: "/components/chip", text: "Chip" },
            { link: "/components/separator", text: "Separator" },
          ],
          text: "Layout and content",
        },
        {
          items: [
            { link: "/components/color-swatch", text: "ColorSwatch" },
            { link: "/components/color-area", text: "ColorArea" },
            { link: "/components/color-picker", text: "ColorPicker" },
            { link: "/components/color-slider", text: "ColorSlider" },
            { link: "/components/color-field", text: "ColorField" },
            { link: "/components/color-swatch-picker", text: "ColorSwatchPicker" },
          ],
          text: "Colors",
        },
        {
          items: [
            { link: "/components/avatar", text: "Avatar" },
            { link: "/components/avatar-group", text: "AvatarGroup" },
          ],
          text: "Media",
        },
        {
          items: [
            { link: "/components/alert", text: "Alert" },
            { link: "/components/toast", text: "Toast" },
            { link: "/components/spinner", text: "Spinner" },
            { link: "/components/skeleton", text: "Skeleton" },
            { link: "/components/empty-state", text: "EmptyState" },
            { link: "/components/progress-bar", text: "ProgressBar" },
            { link: "/components/progress-circle", text: "ProgressCircle" },
            { link: "/components/meter", text: "Meter" },
          ],
          text: "Feedback",
        },
        {
          items: [{ link: "/components/scroll-shadow", text: "ScrollShadow" }],
          text: "Utilities",
        },
      ],
      "/guide/": [
        {
          items: [
            { link: "/guide/", text: "Introduction" },
            { link: "/guide/installation", text: "Installation" },
            { link: "/guide/vapor", text: "Vapor mode" },
          ],
          text: "Getting started",
        },
        {
          items: [
            { link: "/guide/accessibility", text: "Accessibility" },
            { link: "/guide/calendar-systems", text: "Calendar systems" },
            { link: "/guide/storybook", text: "The rest of the components" },
          ],
          text: "Going further",
        },
        {
          items: [{ link: "/guide/composables", text: "Composables" }],
          text: "Building your own",
        },
      ],
      "/patterns/": [
        {
          items: [
            { link: "/patterns/", text: "Overview" },
            { link: "/patterns/form", text: "Form" },
            { link: "/patterns/data-table", text: "Data table" },
            { link: "/patterns/app-shell", text: "App shell" },
            { link: "/patterns/overlays", text: "Overlays" },
            { link: "/patterns/settings", text: "Settings" },
            { link: "/patterns/upload", text: "Upload" },
            { link: "/patterns/async", text: "Async states" },
            { link: "/patterns/scheduling", text: "Scheduling" },
          ],
          text: "Patterns",
        },
      ],
      "/theming/": [
        {
          items: [
            { link: "/theming/", text: "Overview" },
            { link: "/theming/tokens", text: "Tokens" },
            { link: "/theming/state-colors", text: "State colors" },
            { link: "/theming/custom-theme", text: "Custom themes" },
          ],
          text: "Theming",
        },
        {
          items: [
            { link: "/theming/class-names", text: "Class names" },
            { link: "/theming/variants", text: "Variants" },
            { link: "/theming/forced-colors", text: "Forced colors" },
          ],
          text: "Authoring",
        },
      ],
    },
    socialLinks: [{ icon: "github", link: "https://github.com/daopk/ropav" }],
  },
  title: "Ropav",

  /**
   * No `vue: { features: { vapor: true } }`. VitePress ships its theme as raw SFCs that this
   * same plugin instance compiles, and the flag is global. Every SFC in `ropav` carries the
   * `vapor` attribute itself, which the compiler picks up without any plugin option.
   */
  vite: {
    /*
     * The published Storybook, so any build produces links that work — a fork, a preview
     * deploy or somebody's laptop, none of which should have to know an environment variable.
     * `ROPAV_STORYBOOK_URL` overrides it, and an empty one turns the links back into plain
     * text rather than shipping an address the reader cannot open.
     */
    define: {
      __STORYBOOK_URL__: JSON.stringify(
        (process.env["ROPAV_STORYBOOK_URL"] ?? STORYBOOK).replace(/\/$/, ""),
      ),
    },
    // `ropav` resolves to workspace source, so it is crawled rather than pre-bundled. Its own
    // dependencies are discovered through that crawl; naming them here instead only warns,
    // because they do not resolve from this package's own root.
    optimizeDeps: { exclude: ["@ropav/styles", "ropav"] },
    plugins: [tailwindcss()],
    // A second Vue is the one failure that silently breaks the Vapor runtime.
    resolve: { dedupe: ["@vue/runtime-dom", "@vue/shared", "vue"] },
  },
});
