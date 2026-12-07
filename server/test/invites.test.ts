import { afterAll, beforeEach, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';
import { randomToken, sha256 } from '../src/lib/tokens.js';
import { makeWedding, makeMember, sessionCookieFor, cleanupDatabase } from './helpers.js';

const app = createApp();

async function makeInvite(weddingId: string, overrides: Partial<{ expired: boolean; revoked: boolean; accepted: boolean }> = {}) {
  const token = randomToken();
  const invite = await prisma.invite.create({
    data: {
      weddingId,
      tokenHash: sha256(token),
      inviteeName: 'Guest',
      roleTitle: 'Groomsman',
      presetChannelIds: [],
      presetTeamIds: [],
      expiresAt: overrides.expired ? new Date(Date.now() - 1000) : new Date(Date.now() + 1000 * 60 * 60),
      revokedAt: overrides.revoked ? new Date() : null,
    },
  });
  if (overrides.accepted) {
    const m = await makeMember(weddingId);
    await prisma.invite.update({ where: { id: invite.id }, data: { acceptedMemberId: m.id } });
  }
  return { token, invite };
}

describe('invites', () => {
  afterAll(async () => {
    await cleanupDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupDatabase();
  });

  it('preview does not consume the invite', async () => {
    const wedding = await makeWedding();
    const { token } = await makeInvite(wedding.id);

    await request(app).get(`/api/invites/${token}/preview`).expect(200);
    const second = await request(app).get(`/api/invites/${token}/preview`).expect(200);
    expect(second.body.roleTitle).toBe('Groomsman');
  });

  it('join is single use', async () => {
    const wedding = await makeWedding();
    const { token } = await makeInvite(wedding.id);

    const first = await request(app).post(`/api/auth/join/${token}`).send({ displayName: 'Lee' });
    expect(first.status).toBe(201);

    const second = await request(app).post(`/api/auth/join/${token}`).send({ displayName: 'Lee again' });
    expect(second.status).toBe(404);
  });

  it('expired and revoked tokens fail', async () => {
    const wedding = await makeWedding();
    const { token: expiredToken } = await makeInvite(wedding.id, { expired: true });
    const { token: revokedToken } = await makeInvite(wedding.id, { revoked: true });

    await request(app).get(`/api/invites/${expiredToken}/preview`).expect(404);
    await request(app).get(`/api/invites/${revokedToken}/preview`).expect(404);
    await request(app).post(`/api/auth/join/${expiredToken}`).send({ displayName: 'X' }).expect(404);
    await request(app).post(`/api/auth/join/${revokedToken}`).send({ displayName: 'X' }).expect(404);
  });

  it('two simultaneous joins create exactly one member', async () => {
    const wedding = await makeWedding();
    const { token } = await makeInvite(wedding.id);

    const [a, b] = await Promise.all([
      request(app).post(`/api/auth/join/${token}`).send({ displayName: 'Racer A' }),
      request(app).post(`/api/auth/join/${token}`).send({ displayName: 'Racer B' }),
    ]);
    const successes = [a, b].filter((r) => r.status === 201);
    expect(successes.length).toBe(1);

    const members = await prisma.member.findMany({ where: { weddingId: wedding.id } });
    expect(members.length).toBe(1);
  });

  it('a device already signed in to this wedding sees "already joined" instead of double-joining', async () => {
    const wedding = await makeWedding();
    const existing = await makeMember(wedding.id, { displayName: 'Already here' });
    const cookie = await sessionCookieFor(existing.id);
    const { token } = await makeInvite(wedding.id);

    const res = await request(app)
      .post(`/api/auth/join/${token}`)
      .set('Cookie', cookie)
      .send({ displayName: 'New name' });
    expect(res.status).toBe(200);
    expect(res.body.alreadyJoined).toBe(true);

    const members = await prisma.member.findMany({ where: { weddingId: wedding.id } });
    expect(members.length).toBe(1);
  });

  it('only an admin can create an invite', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id);
    const cookie = await sessionCookieFor(member.id);
    const res = await request(app)
      .post('/api/invites')
      .set('Cookie', cookie)
      .send({ inviteeName: 'X', roleTitle: 'Vendor', channelIds: [], teamIds: [] });
    expect(res.status).toBe(403);
  });
});
