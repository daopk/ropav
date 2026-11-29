import path from "node:path";

import { vueBrowserConfig } from "@ropav/testing/configs/vue";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig, mergeConfig } from "vitest/config";

/**
 * The browser suites that depend on how an engine scrolls, run again in WebKit.
 *
 * Opt-in (`pnpm --filter ropav test:webkit`) rather than part of `pnpm test`: it needs Playwright's
 * WebKit build installed, and only the parts whose behaviour is the browser's own — the sheet's
 * scroll stage, snapping and view timelines — read differently from one engine to the next.
 */
const config = mergeConfig(
  vueBrowserConfig,
  defineConfig({
    plugins: [vue({ features: { vapor: true } }), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    test: {
      include: ["tests/components/sheet/**/*.browser.test.ts"],
      name: "vue-webkit",
      passWithNoTests: false,
      setupFiles: [path.resolve(import.meta.dirname, "tests/setup-styles.ts")],
    },
  }),
);

// Replaced rather than merged: `mergeConfig` would append WebKit to the Chromium instance.
config.test!.browser!.instances = [{ browser: "webkit" }];

export default config;
