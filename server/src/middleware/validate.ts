import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { badRequest } from '../lib/httpErrors.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return badRequest(res, result.error.issues[0]?.message ?? 'Invalid request body');
    }
    req.body = result.data;
    next();
  };
}
