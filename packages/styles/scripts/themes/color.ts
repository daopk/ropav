/**
 * OKLCH colour generation for Ropav themes.
 *
 * Ported from HeroUI v3's theme builder
 * (`apps/docs/src/app/[lang]/themes/utils/generate-theme-colors.ts`), which is where the
 * preset themes shipped in `themes/` come from. The maths is kept byte-for-byte, so
 * `--check-default` stays a meaningful comparison against the hand-written
 * `themes/default.css`.
 *
 * Build-time only — nothing here ships to consumers. Run `pnpm generate:themes`.
 */

/* -------------------------------------------------------------------------------------------------
 * Baseline theme values (from packages/styles/themes/hero.css)
 *
 * HeroUI's own palette, which `default` started from and has since been retuned away from —
 * `hero` is the copy that still matches these numbers.
 * -----------------------------------------------------------------------------------------------*/

// Baseline accent, the hue every preset's semantic blend is measured against.
export const DEFAULT_ACCENT = {
  chroma: 0.195,
  hue: 253.83,
  lightness: 0.6204,
};

const SEMANTIC_HUE_BLEND_FACTOR = 0.12; // 12% influence from base hue

// Baseline theme values from `themes/hero.css` - what a preset adjusts
const DEFAULT_THEME_VALUES = {
  dark: {
    background: { c: 0.005, h: 285.823, l: 0.12 },
    border: { c: 0.006, h: 286.033, l: 0.28 },
    default: { c: 0.006, h: 286.033, l: 0.274 },

    foreground: { c: 0, h: 0, l: 0.9911 },

    muted: { c: 0.015, h: 286.067, l: 0.705 },

    overlay: { c: 0.0059, h: 285.89, l: 0.2103 },

    scrollbar: { c: 0.015, h: 286.067, l: 0.705 },

    segment: { c: 0.01, h: 285.93, l: 0.3964 },

    separator: { c: 0.006, h: 286.033, l: 0.25 },
    // Snow
    surface: { c: 0.0059, h: 285.89, l: 0.2103 },
    surfaceSecondary: { c: 0.0037, h: 286.14, l: 0.257 },
    surfaceTertiary: { c: 0.0024, h: 247.91, l: 0.2721 },
  },
  light: {
    background: { c: 0, h: 0, l: 0.9702 },
    border: { c: 0.004, h: 286.32, l: 0.9 },

    default: { c: 0.001, h: 286.375, l: 0.94 },

    foreground: { c: 0.0059, h: 285.89, l: 0.2103 },

    // Pure white
    muted: { c: 0.0138, h: 285.94, l: 0.516 },
    // Pure white
    overlay: { c: 0, h: 0, l: 1 },
    scrollbar: { c: 0.006, h: 286.286, l: 0.871 },
    segment: { c: 0, h: 0, l: 1 },
    separator: { c: 0.004, h: 286.32, l: 0.92 },
    surface: { c: 0, h: 0, l: 1 }, // Pure white
    surfaceSecondary: { c: 0.0013, h: 286.37, l: 0.9524 },
    surfaceTertiary: { c: 0.0013, h: 286.37, l: 0.9373 },
  },
};

// Semantic color defaults (from `themes/hero.css`)
const SEMANTIC_COLORS = {
  /**
   * Danger moves further from the page than the other two, and in opposite directions per scheme,
   * because it is the only semantic colour the library paints both as a solid fill carrying a
   * button label and as body text - `field-error`, `error-message`, and the destructive menu item.
   *
   * Those two jobs pull the same way within a scheme and opposite ways across them: on a light
   * page both want a dark red, on a dark page both want a light one. A value between the two, which
   * is where this sat, fails both. There is no third option - contrast against white multiplied by
   * contrast against black is 21 for any colour, so a red that carries white text at AA is by
   * construction too dark to read against a dark page.
   *
   * Crossing `LIGHTNESS_THRESHOLD` in dark is deliberate: it is what hands the solid fill a dark
   * label, the way the brand themes whose reds already sit up here are handled.
   */
  danger: {
    chromaDark: 0.1967,
    chromaLight: 0.2328,
    hue: 25.74,
    hueDark: 24.63,
    lightnessDark: 0.7,
    lightnessLight: 0.55,
  },
  success: {
    chromaDark: 0.1935,
    chromaLight: 0.1935,
    hue: 150.81,
    lightnessDark: 0.7329,
    lightnessLight: 0.7329,
  },
  warning: {
    chromaDark: 0.1388,

    // Warning hue for dark theme (different from light theme)
    chromaLight: 0.1585,
    hue: 72.33,
    hueDark: 76.34,
    lightnessDark: 0.8203,
    lightnessLight: 0.7819,
  },
};

/* -------------------------------------------------------------------------------------------------
 * Types
 * -----------------------------------------------------------------------------------------------*/

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface ThemeColor {
  name: string;
  oklchLight: string;
  oklchDark: string;
}

export interface GeneratedThemeColors {
  // Core colors
  background: ThemeColor;
  foreground: ThemeColor;
  accent: ThemeColor;
  accentForeground: ThemeColor;
  focus: ThemeColor;

  // UI colors
  muted: ThemeColor;
  default: ThemeColor;
  defaultForeground: ThemeColor;
  surface: ThemeColor;
  surfaceForeground: ThemeColor;
  surfaceSecondary: ThemeColor;
  surfaceSecondaryForeground: ThemeColor;
  surfaceTertiary: ThemeColor;
  surfaceTertiaryForeground: ThemeColor;
  overlay: ThemeColor;
  overlayForeground: ThemeColor;
  scrollbar: ThemeColor;
  segment: ThemeColor;
  segmentForeground: ThemeColor;
  border: ThemeColor;
  separator: ThemeColor;

  // Field colors
  fieldBackground: ThemeColor;
  fieldForeground: ThemeColor;
  fieldPlaceholder: ThemeColor;

  // Semantic colors
  success: ThemeColor;
  successForeground: ThemeColor;
  warning: ThemeColor;
  warningForeground: ThemeColor;
  danger: ThemeColor;
  dangerForeground: ThemeColor;
}

/**
 * Semantic color override for a single color (success, warning, or danger)
 */
export interface SemanticColorOverride {
  /** OKLCH color string e.g. "oklch(0.5148 0.1337 146.82)" */
  color: string;
  /** Optional foreground color - if not provided, will be calculated automatically */
  foreground?: string;
}

/**
 * Semantic color overrides for light and dark modes.
 * Allows themes to specify exact semantic colors instead of using calculated values.
 */
export interface SemanticOverrides {
  light?: {
    /** Override the accent foreground color (text on accent background) */
    accentForeground?: string;
    danger?: SemanticColorOverride;
    success?: SemanticColorOverride;
    warning?: SemanticColorOverride;
  };
  dark?: {
    /** Override the accent foreground color (text on accent background) */
    accentForeground?: string;
    danger?: SemanticColorOverride;
    success?: SemanticColorOverride;
    warning?: SemanticColorOverride;
  };
}

export interface ColorGenerationParams {
  /** Lightness value for accent color (0-1) */
  lightness: number;
  /** Chroma value for accent and gray tinting (0-0.4) */
  chroma: number;
  /** Hue value for all colors (0-360) */
  hue: number;
  /** Base chroma for gray/neutral colors (optional, defaults to subtle value) */
  grayChroma?: number;
  /** Optional semantic color overrides for light/dark modes */
  semanticOverrides?: SemanticOverrides;
}

/* -------------------------------------------------------------------------------------------------
 * Utility Functions
 * -----------------------------------------------------------------------------------------------*/

/**
 * Adjust hue of a color object, keeping lightness and chroma
 */
function adjustHue(color: OklchColor, newHue: number): OklchColor {
  return { ...color, h: newHue };
}

/**
 * Adjust chroma of a color object, keeping lightness and hue
 */
function adjustChroma(color: OklchColor, newChroma: number): OklchColor {
  return { ...color, c: Math.max(0, newChroma) };
}

/**
 * Drop the trailing zeros `toFixed` leaves behind, so `0.0000` reads as `0`.
 *
 * Cosmetic, but it has to happen here: `oxfmt` normalises number literals the same way, and
 * a generator whose output the formatter then rewrites would dirty the tree on every run.
 */
function trimZeros(value: string): string {
  return value.includes(".") ? value.replace(/\.?0+$/, "") : value;
}

/**
 * Format a color object to OKLCH string
 */
export function formatOklch(color: OklchColor): string {
  const l = trimZeros((color.l * 100).toFixed(2));
  const c = trimZeros(color.c.toFixed(4));
  const h = trimZeros(color.h.toFixed(2));

  return `oklch(${l}% ${c} ${h})`;
}

/**
 * Parse an OKLCH string to color object
 */
export function parseOklch(value: string): OklchColor | null {
  // Handle CSS variable references
  if (value.startsWith("var(")) {
    return null;
  }

  // Parse OKLCH string - format: oklch(L C H) or oklch(L% C H)
  const match = value.match(/oklch\(([0-9.]+)%?\s+([0-9.]+)\s+([0-9.]+|none)\)/);

  if (match && match[1] && match[2] && match[3]) {
    const l = match[1].includes("%") ? parseFloat(match[1]) / 100 : parseFloat(match[1]);
    const c = parseFloat(match[2]);
    const h = match[3] === "none" ? 0 : parseFloat(match[3]);

    // Normalize lightness if given as percentage > 1
    const normalizedL = l > 1 ? l / 100 : l;

    return { c, h, l: normalizedL };
  }

  return null;
}

/**
 * Calculate a blended hue for semantic colors based on the base hue
 * This creates cohesion while maintaining semantic meaning
 */
function calculateSemanticHue(semanticDefaultHue: number, baseHue: number): number {
  const hueOffset = (baseHue - DEFAULT_ACCENT.hue) * SEMANTIC_HUE_BLEND_FACTOR;
  let newHue = semanticDefaultHue + hueOffset;

  // Normalize to 0-360 range
  while (newHue < 0) newHue += 360;
  while (newHue >= 360) newHue -= 360;

  return newHue;
}

/**
 * Calculate foreground color based on background lightness
 * Uses OKLCH perceptual uniformity for accurate contrast decisions
 */
export function calculateForeground(oklchString: string): string {
  const color = parseOklch(oklchString);

  if (!color) return "oklch(99.11% 0 0)"; // fallback to snow

  const { c, h, l } = color;

  // OKLCH lightness is perceptually uniform, 0.65 is a good threshold
  if (l > 0.65) {
    // Light background → dark foreground
    return `oklch(15% ${Math.min(c * 0.3, 0.05).toFixed(4)} ${h.toFixed(2)})`;
  } else {
    // Dark background → light foreground
    return `oklch(98% ${Math.min(c * 0.1, 0.02).toFixed(4)} ${h.toFixed(2)})`;
  }
}

/**
 * Calculate accent foreground color for solid accent backgrounds
 * Optimized for button text on accent-colored backgrounds
 */
export function calculateAccentForeground(lightness: number, chroma: number, hue: number): string {
  // For accent colors, we typically want high contrast
  // If accent is light (> 0.65), use dark foreground
  // If accent is dark (< 0.65), use light foreground
  if (lightness > 0.65) {
    return `oklch(15% ${Math.min(chroma * 0.2, 0.03).toFixed(4)} ${hue.toFixed(2)})`;
  } else {
    return `oklch(99.11% 0 0)`; // Snow white for dark accents
  }
}

/**
 * Generate a semantic color with appropriate foreground
 */
function generateSemanticColor(
  name: string,
  config: (typeof SEMANTIC_COLORS)["success"],
  baseHue: number,
  grayChroma: number,
): { color: ThemeColor; foreground: ThemeColor } {
  // Calculate blended hue
  const adjustedHue = calculateSemanticHue(config.hue, baseHue);
  const adjustedHueDark = calculateSemanticHue(
    "hueDark" in config ? (config.hueDark as number) : config.hue,
    baseHue,
  );

  // Scale chroma slightly based on gray chroma for visual harmony
  const chromaBoost = 1 + grayChroma * 2;
  const chromaLight = Math.min(config.chromaLight * chromaBoost, 0.35);
  const chromaDark = Math.min(config.chromaDark * chromaBoost, 0.35);

  const colorLight = formatOklch({ c: chromaLight, h: adjustedHue, l: config.lightnessLight });
  const colorDark = formatOklch({ c: chromaDark, h: adjustedHueDark, l: config.lightnessDark });

  // Determine foreground color based on semantic color lightness
  // Threshold ~0.67: Success (0.73), Warning (0.78) and dark-scheme Danger (0.70) → dark fg;
  // light-scheme Danger (0.55) → light fg
  const LIGHTNESS_THRESHOLD = 0.67;

  const fgLightTheme =
    config.lightnessLight > LIGHTNESS_THRESHOLD
      ? formatOklch({ c: 0.0059, h: adjustedHue, l: 0.2103 }) // Eclipse-like (dark)
      : "oklch(99.11% 0 0)"; // Snow (white)

  const fgDarkTheme =
    config.lightnessDark > LIGHTNESS_THRESHOLD
      ? formatOklch({ c: 0.0059, h: adjustedHueDark, l: 0.2103 }) // Eclipse-like (dark)
      : "oklch(99.11% 0 0)"; // Snow (white)

  return {
    color: {
      name: `--rp-${name}`,
      oklchDark: colorDark,
      oklchLight: colorLight,
    },
    foreground: {
      name: `--rp-${name}-foreground`,
      oklchDark: fgDarkTheme,
      oklchLight: fgLightTheme,
    },
  };
}

/* -------------------------------------------------------------------------------------------------
 * Main Color Generation Function
 * -----------------------------------------------------------------------------------------------*/

/**
 * Generate all theme colors based on lightness, chroma, and hue
 *
 * Unlike the storybook version, this supports:
 * - Lightness customization for accent colors
 * - Full theme color generation for both light and dark modes
 * - Semantic color overrides for specific themes
 */
export function generateThemeColors(params: ColorGenerationParams): GeneratedThemeColors {
  const {
    lightness,
    chroma,
    hue,
    grayChroma = Math.min(chroma * 0.05, 0.015),
    semanticOverrides,
  } = params;

  // Get defaults
  const defaultsLight = DEFAULT_THEME_VALUES.light;
  const defaultsDark = DEFAULT_THEME_VALUES.dark;

  // --rp-accent: Apply all three parameters (lightness, chroma, hue)
  const accentLight = formatOklch({ c: chroma, h: hue, l: lightness });
  const accentDark = formatOklch({ c: chroma, h: hue, l: lightness }); // Same for both modes typically

  const accent: ThemeColor = {
    name: "--rp-accent",
    oklchDark: accentDark,
    oklchLight: accentLight,
  };

  // --rp-accent-foreground: Use override if provided, otherwise calculate based on accent lightness
  const accentForeground: ThemeColor = {
    name: "--rp-accent-foreground",
    oklchDark:
      semanticOverrides?.dark?.accentForeground ??
      calculateAccentForeground(lightness, chroma, hue),
    oklchLight:
      semanticOverrides?.light?.accentForeground ??
      calculateAccentForeground(lightness, chroma, hue),
  };

  // --rp-focus: Same as accent
  const focus: ThemeColor = {
    name: "--rp-focus",
    oklchDark: accentDark,
    oklchLight: accentLight,
  };

  // --rp-background: Apply hue and gray chroma adjustments
  const background: ThemeColor = {
    name: "--rp-background",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.background, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.background, hue), grayChroma)),
  };

  // --rp-foreground: Apply hue and chroma adjustments
  const foreground: ThemeColor = {
    name: "--rp-foreground",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.foreground, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.foreground, hue), grayChroma)),
  };

  // --rp-muted: Apply hue and gray chroma adjustments
  const muted: ThemeColor = {
    name: "--rp-muted",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.muted, hue), grayChroma * 2)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.muted, hue), grayChroma * 2)),
  };

  // --rp-default: Apply hue and gray chroma adjustments
  const defaultColor: ThemeColor = {
    name: "--rp-default",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.default, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.default, hue), grayChroma)),
  };

  // --rp-default-foreground: Eclipse with adjusted hue / Snow
  const defaultForeground: ThemeColor = {
    name: "--rp-default-foreground",
    oklchDark: "oklch(99.11% 0 0)",
    oklchLight: formatOklch({ c: 0.0059, h: hue, l: 0.2103 }), // Snow
  };

  // --rp-surface: Apply subtle hue and chroma
  const surface: ThemeColor = {
    name: "--rp-surface",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.surface, hue), grayChroma * 2)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.surface, hue), grayChroma * 0.5)),
  };

  // --rp-surface-foreground: Same as foreground
  const surfaceForeground: ThemeColor = {
    name: "--rp-surface-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-surface-secondary: Apply hue and chroma adjustments
  const surfaceSecondary: ThemeColor = {
    name: "--rp-surface-secondary",
    oklchDark: formatOklch(
      adjustChroma(adjustHue(defaultsDark.surfaceSecondary, hue), grayChroma * 1.5),
    ),
    oklchLight: formatOklch(
      adjustChroma(adjustHue(defaultsLight.surfaceSecondary, hue), grayChroma * 0.8),
    ),
  };

  // --rp-surface-secondary-foreground: Uses foreground value
  const surfaceSecondaryForeground: ThemeColor = {
    name: "--rp-surface-secondary-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-surface-tertiary: Apply hue and chroma adjustments
  const surfaceTertiary: ThemeColor = {
    name: "--rp-surface-tertiary",
    oklchDark: formatOklch(
      adjustChroma(adjustHue(defaultsDark.surfaceTertiary, hue), grayChroma * 1.5),
    ),
    oklchLight: formatOklch(
      adjustChroma(adjustHue(defaultsLight.surfaceTertiary, hue), grayChroma * 0.8),
    ),
  };

  // --rp-surface-tertiary-foreground: Uses foreground value
  const surfaceTertiaryForeground: ThemeColor = {
    name: "--rp-surface-tertiary-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-overlay: Apply subtle hue and chroma
  const overlay: ThemeColor = {
    name: "--rp-overlay",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.overlay, hue), grayChroma * 2)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.overlay, hue), grayChroma * 0.3)),
  };

  // --rp-overlay-foreground: Same as foreground
  const overlayForeground: ThemeColor = {
    name: "--rp-overlay-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-scrollbar: Apply hue and gray chroma
  const scrollbar: ThemeColor = {
    name: "--rp-scrollbar",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.scrollbar, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.scrollbar, hue), grayChroma)),
  };

  // --rp-segment: Apply hue and gray chroma
  const segment: ThemeColor = {
    name: "--rp-segment",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.segment, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.segment, hue), grayChroma)),
  };

  // --rp-segment-foreground: Same as foreground
  const segmentForeground: ThemeColor = {
    name: "--rp-segment-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-border: Apply hue and gray chroma
  const border: ThemeColor = {
    name: "--rp-border",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.border, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.border, hue), grayChroma)),
  };

  // --rp-separator: Apply hue and gray chroma
  const separator: ThemeColor = {
    name: "--rp-separator",
    oklchDark: formatOklch(adjustChroma(adjustHue(defaultsDark.separator, hue), grayChroma)),
    oklchLight: formatOklch(adjustChroma(adjustHue(defaultsLight.separator, hue), grayChroma)),
  };

  // --rp-field-background: Same as surface (white in light, dark surface in dark)
  const fieldBackground: ThemeColor = {
    name: "--rp-field-background",
    oklchDark: surface.oklchDark,
    oklchLight: surface.oklchLight,
  };

  // --rp-field-foreground: Same as foreground
  const fieldForeground: ThemeColor = {
    name: "--rp-field-foreground",
    oklchDark: foreground.oklchDark,
    oklchLight: foreground.oklchLight,
  };

  // --rp-field-placeholder: Same as muted
  const fieldPlaceholder: ThemeColor = {
    name: "--rp-field-placeholder",
    oklchDark: muted.oklchDark,
    oklchLight: muted.oklchLight,
  };

  // Generate semantic colors - use overrides if provided, otherwise calculate
  let successColors: { color: ThemeColor; foreground: ThemeColor };
  let warningColors: { color: ThemeColor; foreground: ThemeColor };
  let dangerColors: { color: ThemeColor; foreground: ThemeColor };

  // Check for success overrides
  const lightSuccessOverride = semanticOverrides?.light?.success;
  const darkSuccessOverride = semanticOverrides?.dark?.success;

  if (lightSuccessOverride || darkSuccessOverride) {
    // Use overrides where provided, fall back to calculated values
    const calculated = generateSemanticColor("success", SEMANTIC_COLORS.success, hue, grayChroma);

    successColors = {
      color: {
        name: "--rp-success",
        oklchDark: darkSuccessOverride?.color ?? calculated.color.oklchDark,
        oklchLight: lightSuccessOverride?.color ?? calculated.color.oklchLight,
      },
      foreground: {
        name: "--rp-success-foreground",
        oklchDark:
          darkSuccessOverride?.foreground ??
          calculateForeground(darkSuccessOverride?.color ?? calculated.color.oklchDark),
        oklchLight:
          lightSuccessOverride?.foreground ??
          calculateForeground(lightSuccessOverride?.color ?? calculated.color.oklchLight),
      },
    };
  } else {
    successColors = generateSemanticColor("success", SEMANTIC_COLORS.success, hue, grayChroma);
  }

  // Check for warning overrides
  const lightWarningOverride = semanticOverrides?.light?.warning;
  const darkWarningOverride = semanticOverrides?.dark?.warning;

  if (lightWarningOverride || darkWarningOverride) {
    const calculated = generateSemanticColor("warning", SEMANTIC_COLORS.warning, hue, grayChroma);

    warningColors = {
      color: {
        name: "--rp-warning",
        oklchDark: darkWarningOverride?.color ?? calculated.color.oklchDark,
        oklchLight: lightWarningOverride?.color ?? calculated.color.oklchLight,
      },
      foreground: {
        name: "--rp-warning-foreground",
        oklchDark:
          darkWarningOverride?.foreground ??
          calculateForeground(darkWarningOverride?.color ?? calculated.color.oklchDark),
        oklchLight:
          lightWarningOverride?.foreground ??
          calculateForeground(lightWarningOverride?.color ?? calculated.color.oklchLight),
      },
    };
  } else {
    warningColors = generateSemanticColor("warning", SEMANTIC_COLORS.warning, hue, grayChroma);
  }

  // Check for danger overrides
  const lightDangerOverride = semanticOverrides?.light?.danger;
  const darkDangerOverride = semanticOverrides?.dark?.danger;

  if (lightDangerOverride || darkDangerOverride) {
    const calculated = generateSemanticColor("danger", SEMANTIC_COLORS.danger, hue, grayChroma);

    dangerColors = {
      color: {
        name: "--rp-danger",
        oklchDark: darkDangerOverride?.color ?? calculated.color.oklchDark,
        oklchLight: lightDangerOverride?.color ?? calculated.color.oklchLight,
      },
      foreground: {
        name: "--rp-danger-foreground",
        oklchDark:
          darkDangerOverride?.foreground ??
          calculateForeground(darkDangerOverride?.color ?? calculated.color.oklchDark),
        oklchLight:
          lightDangerOverride?.foreground ??
          calculateForeground(lightDangerOverride?.color ?? calculated.color.oklchLight),
      },
    };
  } else {
    dangerColors = generateSemanticColor("danger", SEMANTIC_COLORS.danger, hue, grayChroma);
  }

  return {
    accent,
    accentForeground,

    // Core colors
    background,
    border,

    danger: dangerColors.color,
    dangerForeground: dangerColors.foreground,

    default: defaultColor,
    defaultForeground,

    // Field colors
    fieldBackground,
    fieldForeground,
    fieldPlaceholder,

    focus,
    foreground,

    // UI colors
    muted,
    overlay,
    overlayForeground,
    scrollbar,
    segment,
    segmentForeground,
    separator,

    // Semantic colors
    success: successColors.color,
    successForeground: successColors.foreground,

    surface,
    surfaceForeground,
    surfaceSecondary,
    surfaceSecondaryForeground,
    surfaceTertiary,
    surfaceTertiaryForeground,

    warning: warningColors.color,
    warningForeground: warningColors.foreground,
  };
}

/* -------------------------------------------------------------------------------------------------
 * CSS Variable Building
 * -----------------------------------------------------------------------------------------------*/

/**
 * Static var()-based formulas that mirror packages/styles/themes/default.css.
 * These must be re-declared on scoped elements because CSS custom properties
 * resolve var() at the element where they are defined, not where inherited.
 *
 * Light and dark themes differ in soft percentages:
 *   - Light: accent/warning/success soft 15%/20%, danger 15%/20%
 *   - Dark:  accent/warning/success soft 12%/16%, danger 15%/20%
 */
export function getDerivedColorFormulas(
  theme: "light" | "dark",
  options?: { vibrant?: boolean },
): Record<string, string> {
  const isLight = theme === "light";
  const vibrant = options?.vibrant ?? false;
  const [softPct, softHoverPct] = isLight ? ["15%", "20%"] : ["12%", "16%"];
  const statePct = isLight ? "9%" : "7%";
  const edgePct = isLight ? "18%" : "12%";
  const linePct = isLight ? "48%" : "38%";

  const vibrantSoftFg = "color-mix(in oklab, var(--VAR) 92%, var(--rp-foreground) 8%)";
  const sfFg = (colorVar: string, accessibleFormula: string) =>
    vibrant ? vibrantSoftFg.replace("--VAR", colorVar) : accessibleFormula;

  return {
    "--rp-accent-hover":
      "color-mix(in oklab, var(--rp-accent) 90%, var(--rp-accent-foreground) 10%)",
    "--rp-accent-soft": `color-mix(in oklab, var(--rp-accent) ${softPct}, transparent)`,
    "--rp-accent-soft-foreground": sfFg(
      "accent",
      isLight
        ? "color-mix(in oklab, var(--rp-accent) 70%, var(--rp-foreground) 45%)"
        : "color-mix(in oklab, var(--rp-accent) 80%, var(--rp-foreground) 30%)",
    ),
    "--rp-accent-soft-hover": `color-mix(in oklab, var(--rp-accent) ${softHoverPct}, transparent)`,
    "--rp-background-inverse": "var(--rp-foreground)",
    "--rp-background-secondary":
      "color-mix(in oklab, var(--rp-background) 96%, var(--rp-foreground) 4%)",
    "--rp-background-tertiary":
      "color-mix(in oklab, var(--rp-background) 92%, var(--rp-foreground) 8%)",
    "--rp-border-secondary":
      "color-mix(in oklab, var(--rp-surface) 78%, var(--rp-surface-foreground) 22%)",
    "--rp-border-tertiary":
      "color-mix(in oklab, var(--rp-surface) 66%, var(--rp-surface-foreground) 34%)",
    "--rp-control-line": `color-mix(in oklab, var(--rp-field-foreground, var(--rp-foreground)) ${linePct}, transparent)`,
    "--rp-danger-hover":
      "color-mix(in oklab, var(--rp-danger) 90%, var(--rp-danger-foreground) 10%)",
    "--rp-danger-soft": "color-mix(in oklab, var(--rp-danger) 15%, transparent)",
    "--rp-danger-soft-foreground": sfFg(
      "danger",
      isLight
        ? "color-mix(in oklab, var(--rp-danger) 70%, var(--rp-foreground) 40%)"
        : "color-mix(in oklab, var(--rp-danger) 80%, var(--rp-foreground) 30%)",
    ),
    "--rp-danger-soft-hover": "color-mix(in oklab, var(--rp-danger) 20%, transparent)",
    "--rp-default-hover":
      "color-mix(in oklab, var(--rp-default) 96%, var(--rp-default-foreground) 4%)",
    "--rp-default-soft": "color-mix(in oklab, var(--rp-default) 50%, transparent)",
    "--rp-default-soft-foreground": "var(--rp-default-foreground)",
    "--rp-default-soft-hover": "color-mix(in oklab, var(--rp-default) 60%, transparent)",
    "--rp-field-border-focus":
      "color-mix(in oklab, var(--rp-field-border, var(--rp-border)) 74%, var(--rp-field-foreground, var(--rp-foreground)) 22%)",
    "--rp-field-border-hover":
      "color-mix(in oklab, var(--rp-field-border, var(--rp-border)) 88%, var(--rp-field-foreground, var(--rp-foreground)) 10%)",
    "--rp-field-border-invalid": "var(--rp-danger)",
    "--rp-field-edge": `0 0 0 1px color-mix(in oklab, var(--rp-field-foreground, var(--rp-foreground)) ${edgePct}, transparent) inset`,
    "--rp-field-focus": "var(--rp-field-background, var(--rp-default))",
    "--rp-field-hover":
      "color-mix(in oklab, var(--rp-field-background, var(--rp-default)) 90%, var(--rp-field-foreground, var(--rp-foreground)) 2%)",
    "--rp-separator-secondary":
      "color-mix(in oklab, var(--rp-surface) 85%, var(--rp-surface-foreground) 15%)",
    "--rp-separator-tertiary":
      "color-mix(in oklab, var(--rp-surface) 81%, var(--rp-surface-foreground) 19%)",
    "--rp-state-layer": `color-mix(in oklab, var(--rp-surface-foreground) ${statePct}, transparent)`,
    "--rp-success-hover":
      "color-mix(in oklab, var(--rp-success) 90%, var(--rp-success-foreground) 10%)",
    "--rp-success-soft": `color-mix(in oklab, var(--rp-success) ${softPct}, transparent)`,
    "--rp-success-soft-foreground": sfFg(
      "success",
      isLight
        ? "color-mix(in oklab, var(--rp-success) 80%, var(--rp-foreground) 75%)"
        : "color-mix(in oklab, var(--rp-success) 80%, var(--rp-foreground) 30%)",
    ),
    "--rp-success-soft-hover": `color-mix(in oklab, var(--rp-success) ${softHoverPct}, transparent)`,
    "--rp-surface-hover":
      "color-mix(in oklab, var(--rp-surface) 92%, var(--rp-surface-foreground) 8%)",
    "--rp-warning-hover":
      "color-mix(in oklab, var(--rp-warning) 90%, var(--rp-warning-foreground) 10%)",
    "--rp-warning-soft": `color-mix(in oklab, var(--rp-warning) ${softPct}, transparent)`,
    "--rp-warning-soft-foreground": sfFg(
      "warning",
      isLight
        ? "color-mix(in oklab, var(--rp-warning) 80%, var(--rp-foreground) 70%)"
        : "color-mix(in oklab, var(--rp-warning) 80%, var(--rp-foreground) 30%)",
    ),
    "--rp-warning-soft-hover": `color-mix(in oklab, var(--rp-warning) ${softHoverPct}, transparent)`,
  };
}

/**
 * Get all authored color variables as a flat record.
 */
export function getColorVariablesForElement(
  colors: GeneratedThemeColors,
  theme: "light" | "dark",
): Record<string, string> {
  const isLight = theme === "light";
  const getValue = (color: ThemeColor) => (isLight ? color.oklchLight : color.oklchDark);

  const vars: Record<string, string> = {};

  // Core colors
  vars["--rp-background"] = getValue(colors.background);
  vars["--rp-foreground"] = getValue(colors.foreground);

  // Accent
  vars["--rp-accent"] = getValue(colors.accent);
  vars["--rp-accent-foreground"] = getValue(colors.accentForeground);
  vars["--rp-focus"] = getValue(colors.focus);

  // UI colors
  vars["--rp-muted"] = getValue(colors.muted);

  vars["--rp-default"] = getValue(colors.default);
  vars["--rp-default-foreground"] = getValue(colors.defaultForeground);

  vars["--rp-surface"] = getValue(colors.surface);
  vars["--rp-surface-foreground"] = getValue(colors.surfaceForeground);

  vars["--rp-surface-secondary"] = getValue(colors.surfaceSecondary);
  vars["--rp-surface-secondary-foreground"] = getValue(colors.surfaceSecondaryForeground);

  vars["--rp-surface-tertiary"] = getValue(colors.surfaceTertiary);
  vars["--rp-surface-tertiary-foreground"] = getValue(colors.surfaceTertiaryForeground);

  vars["--rp-overlay"] = getValue(colors.overlay);
  vars["--rp-overlay-foreground"] = getValue(colors.overlayForeground);

  vars["--rp-scrollbar"] = getValue(colors.scrollbar);

  vars["--rp-segment"] = getValue(colors.segment);
  vars["--rp-segment-foreground"] = getValue(colors.segmentForeground);

  /* An edge, as an alpha of the surface foreground - `--rp-surface-hover`'s reasoning, applied to
   * a line. A flat neutral is picked against one fill and then disappears against any other of
   * its own lightness: in the dark half `--rp-separator` sat 0.7% from `--rp-surface-secondary`, so a
   * box drawn on the secondary fill had no edge left. */
  vars["--rp-border"] =
    `color-mix(in oklab, var(--rp-surface-foreground) ${isLight ? "14%" : "20%"}, transparent)`;

  vars["--rp-separator"] =
    `color-mix(in oklab, var(--rp-surface-foreground) ${isLight ? "12%" : "14%"}, transparent)`;

  // Field colors
  vars["--rp-field-background"] = getValue(colors.fieldBackground);
  vars["--rp-field-border"] = "transparent";
  vars["--rp-field-foreground"] = getValue(colors.fieldForeground);
  vars["--rp-field-placeholder"] = getValue(colors.fieldPlaceholder);

  // Semantic colors
  vars["--rp-success"] = getValue(colors.success);
  vars["--rp-success-foreground"] = getValue(colors.successForeground);

  vars["--rp-warning"] = getValue(colors.warning);
  vars["--rp-warning-foreground"] = getValue(colors.warningForeground);

  vars["--rp-danger"] = getValue(colors.danger);
  vars["--rp-danger-foreground"] = getValue(colors.dangerForeground);

  return vars;
}
