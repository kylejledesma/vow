import { Router } from 'express';
import { CreateSongSchema, UpdateSongSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canSetSongStatus } from '../policy/index.js';
import { notFound, forbidden } from '../lib/httpErrors.js';
import { getIo } from '../realtime/io.js';

export const songsRouter = Router();

songsRouter.get('/songs', requireMember, async (req, res) => {
  const songs = await prisma.song.findMany({
    where: { weddingId: req.member!.weddingId },
    orderBy: { createdAt: 'asc' },
  });
  const suggesters = await prisma.member.findMany({ where: { weddingId: req.member!.weddingId } });
  const nameById = new Map(suggesters.map((m) => [m.id, m.displayName]));
  res.json(
    songs.map((s) => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      status: s.status,
      suggestedByName: nameById.get(s.suggestedById),
    })),
  );
});

songsRouter.post('/songs', requireMember, validateBody(CreateSongSchema), async (req, res) => {
  const song = await prisma.song.create({
    data: {
      weddingId: req.member!.weddingId,
      title: req.body.title,
      artist: req.body.artist,
      suggestedById: req.member!.id,
      status: 'request',
    },
  });
  getIo()?.to('wedding').emit('song:changed', { id: song.id });
  res.status(201).json({ id: song.id, title: song.title, artist: song.artist, status: song.status });
});

songsRouter.patch('/songs/:id', requireMember, validateBody(UpdateSongSchema), async (req, res) => {
  if (!canSetSongStatus({ ...req.member!, teamIds: [] })) return forbidden(res);
  const song = await prisma.song.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!song) return notFound(res);
  await prisma.song.update({ where: { id: song.id }, data: { status: req.body.status } });
  getIo()?.to('wedding').emit('song:changed', { id: song.id });
  res.json({ ok: true });
});

songsRouter.delete('/songs/:id', requireMember, async (req, res) => {
  if (!canSetSongStatus({ ...req.member!, teamIds: [] })) return forbidden(res);
  const song = await prisma.song.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!song) return notFound(res);
  await prisma.song.delete({ where: { id: song.id } });
  getIo()?.to('wedding').emit('song:changed', { id: song.id });
  res.status(204).end();
});
