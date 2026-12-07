import type { Response } from 'express';

export function sendError(res: Response, status: number, code: string, message: string): void {
  res.status(status).json({ error: { code, message } });
}

export const notFound = (res: Response, message = 'Not found') =>
  sendError(res, 404, 'not_found', message);
export const forbidden = (res: Response, message = 'Not allowed') =>
  sendError(res, 403, 'forbidden', message);
export const unauthorized = (res: Response, message = 'Sign in required') =>
  sendError(res, 401, 'unauthorized', message);
export const badRequest = (res: Response, message = 'Invalid request') =>
  sendError(res, 400, 'bad_request', message);
export const conflict = (res: Response, message = 'Conflict') =>
  sendError(res, 409, 'conflict', message);
export const tooManyRequests = (res: Response, message = 'Too many requests') =>
  sendError(res, 429, 'rate_limited', message);
