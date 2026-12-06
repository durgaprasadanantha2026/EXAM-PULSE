// Design tokens for ExamPulse. Two schemes ship: light and dark.
//
// Every key matches the "color" block of /app/design_gidelines.json, and the
// dark palette fills the same keys so the two are interchangeable.
//
// Styling a screen or component: build one sheet per scheme at module level and
// index it with the active scheme.
//   const themedStyles = createThemedStyles((colors) => ({ ... }));
//   const styles = themedStyles[scheme];
//
// The screen wipes the whole tree from one corner to the other between the two
// schemes (see src/components/theme-wipe.tsx), so colors stay in plain
// StyleSheets and the transition animates a single clipping window.

import { Platform, StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

export type ColorScheme = "light" | "dark";

const light = {
  // Surfaces: backgrounds, from the screen down to small fills.
  surface: "#FAFAFA", // primary canvas
  onSurface: "#09090B", // text and icons on the canvas
  surfaceSecondary: "#FFFFFF", // cards, sheets, list rows
  onSurfaceSecondary: "#52525B", // text and icons on cards, sheets, rows
  surfaceTertiary: "#F4F4F5", // inputs, chips, deepest nesting
  onSurfaceTertiary: "#71717A", // text on inputs and chips
  surfaceInverse: "#09090B", // tooltips, anything popping against the theme
  onSurfaceInverse: "#FAFAFA", // text and icons on the inverse surface
  muted: "#71717A", // captions, timestamps, placeholders

  // Brand: the identity color and the fills built from it.
  brand: "#09090B",
  onBrand: "#FAFAFA",
  brandPrimary: "#09090B", // primary CTA, selected states
  onBrandPrimary: "#FAFAFA", // text and icons on brandPrimary
  brandSecondary: "#52525B", // secondary CTA, less prominent accents
  onBrandSecondary: "#FAFAFA", // text and icons on brandSecondary
  brandTertiary: "#E4E4E7", // chips, tags, badges, subtle brand moments
  onBrandTertiary: "#09090B", // text and icons on brandTertiary

  // Status: semantic only, never decorative.
  success: "#16A34A",
  onSuccess: "#FFFFFF",
  warning: "#CA8A04",
  onWarning: "#FFFFFF",
  error: "#DC2626",
  onError: "#FFFFFF",
  info: "#2563EB",
  onInfo: "#FFFFFF",

  // Lines
  border: "#E4E4E7", // hairline outline, 1px max: inputs, cards
  borderStrong: "#09090B", // focus rings, selected outlines
  divider: "#E4E4E7", // subtle list separators

  // The lamp switch: enamel plastic, braided thread and fittings.
  lampPlastic: "#F59E0B", // shade, ceiling rose and pull knob
  lampPlasticEdge: "#B45309", // moulded seam on the plastic
  lampCord: "#B91C1C", // the thread you pull and the cord it hangs on
  lampSocket: "#3F3F46", // metal collar under the shade
  lampBulbOff: "#E4E4E7", // bulb glass while the room is bright
  lampBulbOn: "#FDE68A", // bulb glass while the lamp is on
  lampGlow: "#F59E0B", // halo and light beam
};

const dark: ThemeColors = {
  surface: "#09090B",
  onSurface: "#FAFAFA",
  surfaceSecondary: "#111113",
  onSurfaceSecondary: "#A1A1AA",
  surfaceTertiary: "#18181B",
  onSurfaceTertiary: "#A1A1AA",
  surfaceInverse: "#FAFAFA",
  onSurfaceInverse: "#09090B",
  muted: "#A1A1AA",

  brand: "#FAFAFA",
  onBrand: "#09090B",
  brandPrimary: "#FAFAFA",
  onBrandPrimary: "#09090B",
  brandSecondary: "#52525B",
  onBrandSecondary: "#FAFAFA",
  brandTertiary: "#27272A",
  onBrandTertiary: "#FAFAFA",

  success: "#22C55E",
  onSuccess: "#09090B",
  warning: "#FACC15",
  onWarning: "#09090B",
  error: "#F87171",
  onError: "#09090B",
  info: "#60A5FA",
  onInfo: "#09090B",

  border: "#27272A",
  borderStrong: "#FAFAFA",
  divider: "#27272A",

  lampPlastic: "#FBBF24",
  lampPlasticEdge: "#92400E",
  lampCord: "#F87171",
  lampSocket: "#A1A1AA",
  lampBulbOff: "#27272A",
  lampBulbOn: "#FEF3C7",
  lampGlow: "#FBBF24",
};

export type ThemeColors = typeof light;

export const themes: Record<ColorScheme, ThemeColors> = { light, dark };

export const defaultScheme: ColorScheme = "light";

// Monospace for every timer, percentage, count and date (JetBrains Mono is not
// bundled, so the closest system mono is used on each platform).
export const fontMono =
  Platform.select({
    ios: "Menlo",
    android: "monospace",
    web: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    default: "monospace",
  }) ?? "monospace";

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

// Builds the same sheet for both schemes.
export function createThemedStyles<T extends NamedStyles>(
  factory: (colors: ThemeColors) => T,
): { light: T; dark: T } {
  return {
    light: StyleSheet.create(factory(themes.light)) as T,
    dark: StyleSheet.create(factory(themes.dark)) as T,
  };
}

// Subject colours: one accent per subject, defined for both schemes so a card
// keeps its identity when the lamp is pulled.
export type SubjectTone = "physics" | "chemistry" | "maths" | "biology" | "computing" | "custom";

export type SubjectAccent = {
  bar: string; // stripe, yield bar and percentage
  tint: string; // the card's own wash
  text: string; // accent-coloured text on that wash
};

export const subjectAccents: Record<ColorScheme, Record<SubjectTone, SubjectAccent>> = {
  light: {
    physics: { bar: "#2563EB", tint: "#EDF2FE", text: "#1D4ED8" },
    chemistry: { bar: "#EA580C", tint: "#FDF0E7", text: "#C2410C" },
    maths: { bar: "#7C3AED", tint: "#F3EDFE", text: "#6D28D9" },
    biology: { bar: "#16A34A", tint: "#EBF7EF", text: "#15803D" },
    computing: { bar: "#0D9488", tint: "#E6F5F3", text: "#0F766E" },
    custom: { bar: "#71717A", tint: "#F4F4F5", text: "#3F3F46" },
  },
  dark: {
    physics: { bar: "#60A5FA", tint: "#0D1526", text: "#93C5FD" },
    chemistry: { bar: "#FB923C", tint: "#1F1206", text: "#FDBA74" },
    maths: { bar: "#A78BFA", tint: "#150F26", text: "#C4B5FD" },
    biology: { bar: "#4ADE80", tint: "#08170D", text: "#86EFAC" },
    computing: { bar: "#2DD4BF", tint: "#041917", text: "#5EEAD4" },
    custom: { bar: "#A1A1AA", tint: "#131316", text: "#D4D4D8" },
  },
};
