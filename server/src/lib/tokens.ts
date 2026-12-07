import crypto from 'node:crypto';

/** 32 random bytes, base64url-encoded: used for session, invite and recovery tokens. */
export function randomToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function randomSixDigitCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}
