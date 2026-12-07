const ALLOWED_TAGS = new Set([
  'svg',
  'path',
  'rect',
  'circle',
  'line',
  'polygon',
  'polyline',
  'g',
  'text',
  'tspan',
]);

const ALLOWED_ATTRS = new Set([
  'viewBox',
  'xmlns',
  'width',
  'height',
  'd',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'points',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'font-size',
  'font-family',
  'text-anchor',
  'transform',
]);

/**
 * Keeps only an allow-listed set of SVG elements and attributes, and rejects any value
 * containing "url(", "javascript:" or event-handler-looking attribute names, so the model's
 * output can never carry scripts or external references.
 */
export function sanitizeSvg(input: string): string | null {
  const match = /<svg[\s\S]*<\/svg>/i.exec(input);
  if (!match) return null;
  const svg = match[0];

  if (/<script/i.test(svg) || /<foreignObject/i.test(svg) || /<image/i.test(svg)) return null;
  if (/on\w+\s*=/i.test(svg)) return null;
  if (/url\(|javascript:|xlink:href|href=/i.test(svg)) return null;

  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = tagPattern.exec(svg))) {
    if (!ALLOWED_TAGS.has(m[1].toLowerCase())) return null;
  }

  const attrPattern = /([a-zA-Z-:]+)\s*=\s*"[^"]*"/g;
  let a: RegExpExecArray | null;
  while ((a = attrPattern.exec(svg))) {
    const name = a[1].toLowerCase();
    if (name === 'xmlns') continue;
    if (!ALLOWED_ATTRS.has(name)) return null;
  }

  return svg;
}
