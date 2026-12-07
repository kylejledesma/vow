import { Router } from 'express';
import { UpdateThemeSchema } from '@party/shared';
import { ensureAccentContrast } from '@party/shared';
import { prisma } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getIo } from '../realtime/io.js';

export const themeRouter = Router();

themeRouter.put('/wedding/theme', requireAdmin, validateBody(UpdateThemeSchema), async (req, res) => {
  const { accent, ratio, darkened } = ensureAccentContrast(req.body.accent);
  await prisma.wedding.update({
    where: { id: req.member!.weddingId },
    data: { themeAccent: accent, themeBg: req.body.bg, themePaletteKey: req.body.paletteKey },
  });
  getIo()?.to('wedding').emit('theme:changed', { accent, bg: req.body.bg, paletteKey: req.body.paletteKey });
  res.json({ accent, bg: req.body.bg, paletteKey: req.body.paletteKey, contrastRatio: ratio, darkened });
});
