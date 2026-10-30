import type { CSSProperties } from "react";
import { TYPOGRAPHY_PRESETS, type DesignSettings } from "@/lib/settings-schema";

const RADIUS = { none: "0px", subtle: "4px", soft: "10px", round: "18px" } as const;
const SCALE = { compact: 0.88, default: 1, dramatic: 1.14 } as const;

export function themeStyle(design: DesignSettings): CSSProperties {
  const preset = TYPOGRAPHY_PRESETS[design.typography] ?? TYPOGRAPHY_PRESETS["playfair-dm"];
  const c = design.colors;
  return {
    "--c-canvas": c.background,
    "--c-canvas-alt": c.backgroundAlt,
    "--c-ink": c.text,
    "--c-muted": c.textMuted,
    "--c-accent": c.accent,
    "--c-line": c.border,
    "--c-paper": c.surface,
    "--radius": RADIUS[design.radius],
    "--heading-scale": String(SCALE[design.headingScale]),
    "--base-size": `${design.baseFontSize}px`,
    "--font-heading": `var(${preset.heading})`,
    "--font-body": `var(${preset.body})`,
  } as CSSProperties;
}
