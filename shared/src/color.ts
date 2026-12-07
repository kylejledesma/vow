/** WCAG contrast ratio helpers, shared between the theme editor and the server's validation. */

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ];
}

function channelLuminance(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

/** Contrast ratio of a hex color against white (#FFFFFF). */
export function contrastWithWhite(hex: string): number {
  const l1 = 1; // white luminance
  const l2 = relativeLuminance(hex);
  return (l1 + 0.05) / (l2 + 0.05);
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function toHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * If `hex` has less than 4.5:1 contrast against white, darken it (reduce HSL lightness)
 * in steps until it clears the bar. Returns the possibly-darkened color and its ratio.
 */
export function ensureAccentContrast(hex: string): { accent: string; ratio: number; darkened: boolean } {
  let ratio = contrastWithWhite(hex);
  if (ratio >= 4.5) return { accent: hex.toUpperCase(), ratio, darkened: false };
  const [r, g, b] = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);
  const h = hsl[0];
  const s = hsl[1];
  let l = hsl[2];
  let darkened = false;
  for (let i = 0; i < 40 && ratio < 4.5 && l > 0; i++) {
    l = Math.max(0, l - 0.02);
    const [nr, ng, nb] = hslToRgb(h, s, l);
    const candidate = toHex(nr, ng, nb);
    ratio = contrastWithWhite(candidate);
    hex = candidate;
    darkened = true;
  }
  return { accent: hex.toUpperCase(), ratio, darkened };
}
