import type { Request, Response } from 'express';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { randomToken, sha256 } from './tokens.js';

export const SESSION_COOKIE = 'pot_session';
const SESSION_DAYS = 180;

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: config.isProduction,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function createSession(
  res: Response,
  memberId: string,
  deviceLabel?: string,
): Promise<string> {
  const token = randomToken();
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { memberId, tokenHash, deviceLabel: deviceLabel ?? null, expiresAt },
  });
  res.cookie(SESSION_COOKIE, token, cookieOptions());
  return token;
}

export interface AuthedMember {
  id: string;
  weddingId: string;
  isAdmin: boolean;
  isMusicMaster: boolean;
  displayName: string;
}

/** Looks up the session cookie, renews it on use, and returns the member, or null. */
export async function resolveSession(req: Request): Promise<AuthedMember | null> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token || typeof token !== 'string') return null;
  const tokenHash = sha256(token);
  const session = await prisma.session.findUnique({ where: { tokenHash } });
  if (!session || session.expiresAt < new Date()) return null;
  const member = await prisma.member.findUnique({ where: { id: session.memberId } });
  if (!member) return null;
  // Renew on use so active sessions don't expire under a user's feet.
  const newExpiry = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.update({
    where: { id: session.id },
    data: { lastSeenAt: new Date(), expiresAt: newExpiry },
  });
  return {
    id: member.id,
    weddingId: member.weddingId,
    isAdmin: member.isAdmin,
    isMusicMaster: member.isMusicMaster,
    displayName: member.displayName,
  };
}

export async function destroyCurrentSession(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) {
    const tokenHash = sha256(token);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export async function destroyAllSessionsForMember(memberId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { memberId } });
}
