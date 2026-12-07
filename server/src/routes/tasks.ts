import { Router } from 'express';
import { CreateTaskSchema, UpdateTaskSchema } from '@party/shared';
import { prisma } from '../db.js';
import { requireMember, requireAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canTouchTask, canSetTaskDoneOnly } from '../policy/index.js';
import { notFound, forbidden } from '../lib/httpErrors.js';
import { getIo } from '../realtime/io.js';
import { pushAdapter } from '../adapters/push.js';

export const tasksRouter = Router();

function serialize(t: {
  id: string;
  title: string;
  dueDate: string | null;
  assigneeId: string;
  done: boolean;
}) {
  return { id: t.id, title: t.title, dueDate: t.dueDate, assigneeId: t.assigneeId, done: t.done };
}

tasksRouter.get('/tasks', requireMember, async (req, res) => {
  const where = req.member!.isAdmin
    ? { weddingId: req.member!.weddingId }
    : { weddingId: req.member!.weddingId, assigneeId: req.member!.id };
  const tasks = await prisma.task.findMany({ where, orderBy: { createdAt: 'asc' } });
  const assignees = await prisma.member.findMany({ where: { weddingId: req.member!.weddingId } });
  const nameById = new Map(assignees.map((m) => [m.id, m.displayName]));
  res.json(tasks.map((t) => ({ ...serialize(t), assigneeName: nameById.get(t.assigneeId) })));
});

tasksRouter.post('/tasks', requireAdmin, validateBody(CreateTaskSchema), async (req, res) => {
  const task = await prisma.task.create({
    data: {
      weddingId: req.member!.weddingId,
      title: req.body.title,
      dueDate: req.body.dueDate ?? null,
      assigneeId: req.body.assigneeId,
      createdById: req.member!.id,
    },
  });
  getIo()?.to('wedding').emit('task:changed', { id: task.id });
  const assignee = await prisma.member.findUnique({ where: { id: task.assigneeId } });
  if (assignee && assignee.id !== req.member!.id && assignee.notifTaskAssignments) {
    await pushAdapter.sendToMember(assignee.id, {
      title: 'New task assigned',
      body: task.title,
    });
  }
  res.status(201).json(serialize(task));
});

tasksRouter.patch('/tasks/:id', requireMember, validateBody(UpdateTaskSchema), async (req, res) => {
  const task = await prisma.task.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!task) return notFound(res);
  if (!canTouchTask({ ...req.member!, teamIds: [] }, { assigneeId: task.assigneeId })) {
    return forbidden(res);
  }
  if (canSetTaskDoneOnly({ ...req.member!, teamIds: [] }, { assigneeId: task.assigneeId })) {
    const keys = Object.keys(req.body);
    if (keys.some((k) => k !== 'done')) return forbidden(res, 'You may only change done');
  }
  const data: Record<string, unknown> = { ...req.body };
  if (req.body.done !== undefined) {
    data.doneAt = req.body.done ? new Date() : null;
  }
  await prisma.task.update({ where: { id: task.id }, data });
  getIo()?.to('wedding').emit('task:changed', { id: task.id });
  res.json({ ok: true });
});

tasksRouter.delete('/tasks/:id', requireAdmin, async (req, res) => {
  const task = await prisma.task.findFirst({
    where: { id: req.params.id, weddingId: req.member!.weddingId },
  });
  if (!task) return notFound(res);
  await prisma.task.delete({ where: { id: task.id } });
  getIo()?.to('wedding').emit('task:changed', { id: task.id });
  res.status(204).end();
});
