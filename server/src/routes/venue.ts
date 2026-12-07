import { Router } from 'express';
import multer from 'multer';
import { UpdatePinsSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { notFound, badRequest } from '../lib/httpErrors.js';
import { storageAdapter } from '../adapters/storage.js';
import { getIo } from '../realtime/io.js';
import { config } from '../config.js';
import { redrawVenue } from '../lib/redraw.js';

export const venueRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

function sniffType(buf: Buffer): string | null {
  const head = buf.subarray(0, 4).toString('latin1');
  if (head.startsWith('%PDF')) return 'application/pdf';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (head === 'RIFF') return 'image/webp';
  return null;
}

async function serializeVenue(weddingId: string) {
  const venue = await prisma.venue.findFirst({ where: { weddingId }, orderBy: { createdAt: 'desc' } });
  if (!venue) return null;
  const pins = await prisma.venuePin.findMany({ where: { venueId: venue.id }, orderBy: { number: 'asc' } });
  return {
    id: venue.id,
    name: venue.name,
    imageUrl: venue.renderedImagePath,
    originalUrl: venue.sourceFilePath,
    vectorSvg: venue.vectorSvgAccepted ? venue.vectorSvg : null,
    pins: pins.map((p) => ({
      id: p.id,
      number: p.number,
      x: p.x,
      y: p.y,
      name: p.name,
      note: p.note,
      leadMemberId: p.leadMemberId,
    })),
  };
}

venueRouter.get('/venue', requireMember, async (req, res) => {
  const venue = await serializeVenue(req.member!.weddingId);
  if (!venue) return res.json(null);
  res.json(venue);
});

venueRouter.post(
  '/venue/upload',
  requireAdmin,
  upload.fields([{ name: 'original', maxCount: 1 }, { name: 'rendered', maxCount: 1 }]),
  async (req, res) => {
    const files = req.files as Record<string, Express.Multer.File[]> | undefined;
    const original = files?.original?.[0];
    const rendered = files?.rendered?.[0];
    if (!original || !rendered) return badRequest(res, 'Both original and rendered files are required');

    const originalType = sniffType(original.buffer);
    const renderedType = sniffType(rendered.buffer);
    if (!originalType) return badRequest(res, 'Unsupported file type for original upload');
    if (renderedType !== 'image/png') return badRequest(res, 'Rendered preview must be a PNG');

    const stamp = Date.now();
    const originalExt = originalType === 'application/pdf' ? 'pdf' : originalType.split('/')[1];
    const originalUrl = await storageAdapter.save(
      `venue/${req.member!.weddingId}/${stamp}-original.${originalExt}`,
      original.buffer,
      originalType,
    );
    const renderedUrl = await storageAdapter.save(
      `venue/${req.member!.weddingId}/${stamp}-rendered.png`,
      rendered.buffer,
      'image/png',
    );

    const existing = await prisma.venue.findFirst({ where: { weddingId: req.member!.weddingId } });
    const existingPins = existing
      ? await prisma.venuePin.findMany({ where: { venueId: existing.id } })
      : [];

    const venue = await prisma.$transaction(async (tx) => {
      if (existing) await tx.venue.delete({ where: { id: existing.id } });
      const created = await tx.venue.create({
        data: {
          weddingId: req.member!.weddingId,
          name: req.body.name || 'Venue floor plan',
          sourceFilePath: originalUrl,
          renderedImagePath: renderedUrl,
        },
      });
      for (const p of existingPins) {
        await tx.venuePin.create({
          data: {
            venueId: created.id,
            number: p.number,
            x: p.x,
            y: p.y,
            name: p.name,
            note: p.note,
            leadMemberId: p.leadMemberId,
          },
        });
      }
      return created;
    });

    getIo()?.to('wedding').emit('venue:changed', { id: venue.id });
    res.status(201).json(await serializeVenue(req.member!.weddingId));
  },
);

venueRouter.put('/venue/pins', requireAdmin, validateBody(UpdatePinsSchema), async (req, res) => {
  const venue = await prisma.venue.findFirst({ where: { weddingId: req.member!.weddingId } });
  if (!venue) return notFound(res, 'Upload a floor plan first');
  await prisma.$transaction(async (tx) => {
    await tx.venuePin.deleteMany({ where: { venueId: venue.id } });
    for (const p of req.body.pins) {
      await tx.venuePin.create({
        data: {
          venueId: venue.id,
          number: p.number,
          x: p.x,
          y: p.y,
          name: p.name,
          note: p.note,
          leadMemberId: p.leadMemberId ?? null,
        },
      });
    }
  });
  getIo()?.to('wedding').emit('venue:changed', { id: venue.id });
  res.json(await serializeVenue(req.member!.weddingId));
});

venueRouter.post('/venue/redraw', requireAdmin, async (req, res) => {
  if (!config.anthropicApiKey) return badRequest(res, 'AI redraw is not enabled on this server');
  const venue = await prisma.venue.findFirst({ where: { weddingId: req.member!.weddingId } });
  if (!venue) return notFound(res, 'Upload a floor plan first');
  try {
    const svg = await redrawVenue(venue.renderedImagePath);
    await prisma.venue.update({ where: { id: venue.id }, data: { vectorSvg: svg, vectorSvgAccepted: false } });
    res.json({ svg });
  } catch (err: any) {
    badRequest(res, `Redraw failed: ${err?.message ?? 'unknown error'}`);
  }
});

venueRouter.post('/venue/redraw/accept', requireAdmin, async (req, res) => {
  const venue = await prisma.venue.findFirst({ where: { weddingId: req.member!.weddingId } });
  if (!venue || !venue.vectorSvg) return notFound(res);
  await prisma.venue.update({ where: { id: venue.id }, data: { vectorSvgAccepted: true } });
  getIo()?.to('wedding').emit('venue:changed', { id: venue.id });
  res.json({ ok: true });
});

venueRouter.post('/venue/redraw/revert', requireAdmin, async (req, res) => {
  const venue = await prisma.venue.findFirst({ where: { weddingId: req.member!.weddingId } });
  if (!venue) return notFound(res);
  await prisma.venue.update({ where: { id: venue.id }, data: { vectorSvg: null, vectorSvgAccepted: false } });
  getIo()?.to('wedding').emit('venue:changed', { id: venue.id });
  res.json({ ok: true });
});
