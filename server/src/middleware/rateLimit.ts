import type { Request, Response, NextFunction } from 'express';
import { tooManyRequests } from '../lib/httpErrors.js';

interface Bucket {
  count: number;
  resetAt: number;
}

/** A small in-memory fixed-window limiter, keyed by a caller-supplied string plus the client IP. */
export function rateLimit(opts: { windowMs: number; max: number; keyFn?: (req: Request) => string }) {
  const buckets = new Map<string, Bucket>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${opts.keyFn ? opts.keyFn(req) : ''}:${req.ip}`;
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || existing.resetAt < now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return next();
    }
    if (existing.count >= opts.max) {
      return tooManyRequests(res);
    }
    existing.count += 1;
    next();
  };
}
