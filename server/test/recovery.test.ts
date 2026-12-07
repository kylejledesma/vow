import { afterAll, beforeEach, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';
import { sha256 } from '../src/lib/tokens.js';
import { makeWedding, makeMember, cleanupDatabase } from './helpers.js';

const app = createApp();

describe('recovery', () => {
  afterAll(async () => {
    await cleanupDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupDatabase();
  });

  it('returns 204 for both a known and an unknown identifier', async () => {
    const wedding = await makeWedding();
    await makeMember(wedding.id, { email: 'known@example.com' });

    const known = await request(app).post('/api/auth/recover/start').send({ identifier: 'known@example.com' });
    const unknown = await request(app).post('/api/auth/recover/start').send({ identifier: 'nobody@example.com' });
    expect(known.status).toBe(204);
    expect(unknown.status).toBe(204);
  });

  it('expired codes are rejected', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id, { email: 'expired@example.com' });
    await prisma.recoveryCode.create({
      data: {
        memberId: member.id,
        channel: 'email',
        codeHash: sha256('123456'),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    const res = await request(app)
      .post('/api/auth/recover/verify')
      .send({ identifier: 'expired@example.com', code: '123456' });
    expect(res.status).toBe(400);
  });

  it('locks out after 5 wrong attempts', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id, { email: 'locked@example.com' });
    await prisma.recoveryCode.create({
      data: {
        memberId: member.id,
        channel: 'email',
        codeHash: sha256('654321'),
        expiresAt: new Date(Date.now() + 1000 * 60),
      },
    });
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/api/auth/recover/verify')
        .send({ identifier: 'locked@example.com', code: '000000' });
    }
    const res = await request(app)
      .post('/api/auth/recover/verify')
      .send({ identifier: 'locked@example.com', code: '654321' });
    expect(res.status).toBe(400);
  });

  it('a correct, unexpired code starts a session', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id, { email: 'good@example.com' });
    await prisma.recoveryCode.create({
      data: {
        memberId: member.id,
        channel: 'email',
        codeHash: sha256('111222'),
        expiresAt: new Date(Date.now() + 1000 * 60),
      },
    });
    const res = await request(app)
      .post('/api/auth/recover/verify')
      .send({ identifier: 'good@example.com', code: '111222' });
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie']).toBeDefined();
  });
});
