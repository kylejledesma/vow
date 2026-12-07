import { prisma } from '../src/db.js';
import { randomToken, sha256 } from '../src/lib/tokens.js';
import { SESSION_COOKIE } from '../src/lib/sessions.js';

export async function makeWedding() {
  return prisma.wedding.create({
    data: {
      name: 'Test Wedding',
      coupleNames: 'A & B',
      date: '2030-01-01',
      venueName: 'Test Venue',
      timezone: 'America/Denver',
    },
  });
}

export async function makeMember(
  weddingId: string,
  overrides: Partial<{
    displayName: string;
    isAdmin: boolean;
    isMusicMaster: boolean;
    email: string;
  }> = {},
) {
  return prisma.member.create({
    data: {
      weddingId,
      displayName: overrides.displayName ?? 'Test Member',
      roleTitle: 'Guest',
      isAdmin: overrides.isAdmin ?? false,
      isMusicMaster: overrides.isMusicMaster ?? false,
      email: overrides.email,
    },
  });
}

/** Creates a session for the member and returns a Cookie header value for Supertest. */
export async function sessionCookieFor(memberId: string): Promise<string> {
  const token = randomToken();
  await prisma.session.create({
    data: {
      memberId,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });
  return `${SESSION_COOKIE}=${token}`;
}

export async function cleanupDatabase() {
  const tables = [
    'messages',
    'channel_members',
    'channels',
    'announcement_teams',
    'announcements',
    'event_teams',
    'events',
    'tasks',
    'songs',
    'venue_pins',
    'venues',
    'invites',
    'sessions',
    'recovery_codes',
    'push_subscriptions',
    'audit_log',
    'team_members',
    'teams',
    'members',
    'weddings',
  ];
  for (const t of tables) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${t}"`);
  }
}
