import type { Request, Response, NextFunction } from 'express';
import { resolveSession, type AuthedMember } from '../lib/sessions.js';
import { unauthorized, forbidden } from '../lib/httpErrors.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      member?: AuthedMember;
    }
  }
}

export async function attachMember(req: Request, _res: Response, next: NextFunction) {
  req.member = (await resolveSession(req)) ?? undefined;
  next();
}

export function requireMember(req: Request, res: Response, next: NextFunction) {
  if (!req.member) return unauthorized(res);
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.member) return unauthorized(res);
  if (!req.member.isAdmin) return forbidden(res);
  next();
}
