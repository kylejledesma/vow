import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { UPLOAD_ROOT } from '../adapters/storage.js';
import { REDRAW_PROMPT } from './redrawPrompt.js';
import { sanitizeSvg } from './svgSanitize.js';

async function loadImageBase64(renderedImagePath: string): Promise<string> {
  if (config.storageDriver === 'local' && renderedImagePath.startsWith('/uploads/')) {
    const file = await fs.readFile(path.join(UPLOAD_ROOT, renderedImagePath.replace('/uploads/', '')));
    return file.toString('base64');
  }
  const res = await fetch(renderedImagePath);
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.toString('base64');
}

/** Sends the venue PNG to the Anthropic API and returns a sanitized, app-style SVG. Throws on any failure. */
export async function redrawVenue(renderedImagePath: string): Promise<string> {
  const imageBase64 = await loadImageBase64(renderedImagePath);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': config.anthropicApiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.redrawModel,
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/png', data: imageBase64 } },
            { type: 'text', text: REDRAW_PROMPT },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Anthropic API error: ${res.status}`);
  }
  const json = (await res.json()) as { content: { type: string; text?: string }[] };
  const text = json.content.find((c) => c.type === 'text')?.text ?? '';
  const svg = sanitizeSvg(text);
  if (!svg) throw new Error('Model did not return a safe SVG');
  return svg;
}
