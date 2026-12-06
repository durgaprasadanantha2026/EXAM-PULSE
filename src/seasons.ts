// Seasonal backgrounds for ExamPulse. Four flat palettes keep the same
// brutalist structure — one canvas, one pastel band, one deep rail and one deep
// edge — and only swap the colours, so the page reads as a different season
// while the light and dark schemes both stay legible.

import type { ColorScheme } from "../theme";

export type Season = "spring" | "summer" | "autumn" | "winter";

export type SeasonPalette = {
  canvas: string; // the page ground the cards sit on
  band: string; // pastel band along the top edge, behind the lamp and picker
  rail: string; // deep season colour down the left and right edges
  edge: string; // deep season colour along the bottom edge
  swatch: string; // the colour dot on the season picker
};

export const seasonOrder: Season[] = ["spring", "summer", "autumn", "winter"];

export const seasonLabels: Record<Season, string> = {
  spring: "SPRING",
  summer: "SUMMER",
  autumn: "AUTUMN",
  winter: "WINTER",
};

// A fresh install opens on the calendar's own season; the picker overrides it
// and that choice is what loads on the next open.
export function seasonForMonth(month: number): Season {
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "autumn";
  return "winter";
}

export const seasonPalettes: Record<Season, Record<ColorScheme, SeasonPalette>> = {
  spring: {
    light: {
      canvas: "#E9F3E0",
      band: "#CFE6BF",
      rail: "#C2456E", // blossom
      edge: "#5E8C4A", // new leaf
      swatch: "#C2456E",
    },
    dark: {
      canvas: "#0B1310",
      band: "#15301F",
      rail: "#F472B6",
      edge: "#8CCF95",
      swatch: "#F472B6",
    },
  },
  summer: {
    light: {
      canvas: "#FFF3D1",
      band: "#FCE3A0",
      rail: "#C2410C", // hot sand
      edge: "#D97706",
      swatch: "#F59E0B",
    },
    dark: {
      canvas: "#131108",
      band: "#2A220F",
      rail: "#FDBA74",
      edge: "#FCD34D",
      swatch: "#FBBF24",
    },
  },
  autumn: {
    light: {
      canvas: "#F8EDE0",
      band: "#F0D6B8",
      rail: "#A83A0F", // rust
      edge: "#C2740B",
      swatch: "#C2410C",
    },
    dark: {
      canvas: "#120E0A",
      band: "#271C12",
      rail: "#FB923C",
      edge: "#F59E0B",
      swatch: "#FB923C",
    },
  },
  winter: {
    light: {
      canvas: "#E8F1F9",
      band: "#D7E8F5",
      rail: "#2F6FD0", // frost blue
      edge: "#7FA6C9",
      swatch: "#3B82F6",
    },
    dark: {
      canvas: "#0A1017",
      band: "#13222E",
      rail: "#93C5FD",
      edge: "#BFDBFE",
      swatch: "#60A5FA",
    },
  },
};
