export const REDRAW_PROMPT = `You are redrawing a wedding venue floor plan as a single simplified SVG icon-map.

Look at the floor plan image and produce one <svg> element, viewBox="0 0 800 600", containing only:
- <path>, <rect>, <circle>, <line>, <polygon> and <text> elements
- walls as rect or path outlines
- rooms as rect or path shapes, each with a short <text> label
- doors as a short line or arc gap in a wall
- tables/furniture as simple rect or circle shapes

Rules:
- Use only "currentColor" or "none" for fill and stroke, no other colors, gradients, images or CSS.
- No <script>, <foreignObject>, <style>, <image>, external references or event handlers.
- Keep it schematic and legible at small sizes, not photorealistic.
- Output only the raw <svg>...</svg> markup, nothing else.`;
