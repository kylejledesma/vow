import { Router } from 'express';
import { CreateTeamSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

export const teamsRouter = Router();

teamsRouter.get('/teams', requireMember, async (req, res) => {
  const teams = await prisma.team.findMany({ where: { weddingId: req.member!.weddingId } });
  res.json(teams.map((t) => ({ id: t.id, name: t.name })));
});

teamsRouter.post('/teams', requireAdmin, validateBody(CreateTeamSchema), async (req, res) => {
  const team = await prisma.team.create({
    data: { weddingId: req.member!.weddingId, name: req.body.name },
  });
  res.status(201).json({ id: team.id, name: team.name });
});
