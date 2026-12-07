import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';
import { makeWedding, makeMember, sessionCookieFor, cleanupDatabase } from './helpers.js';

const app = createApp();

describe('permission matrix', () => {
  afterAll(async () => {
    await cleanupDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await cleanupDatabase();
  });

  it('a Groomsman cannot read a Bridesmaids-only channel, and gets 404 not 403', async () => {
    const wedding = await makeWedding();
    const groomsman = await makeMember(wedding.id, { displayName: 'Theo' });
    const bridesmaid = await makeMember(wedding.id, { displayName: 'Maya' });
    const bridesmaidsChannel = await prisma.channel.create({
      data: { weddingId: wedding.id, name: 'Bridesmaids', kind: 'team' },
    });
    await prisma.channelMember.create({
      data: { channelId: bridesmaidsChannel.id, memberId: bridesmaid.id },
    });

    const cookie = await sessionCookieFor(groomsman.id);
    const res = await request(app)
      .get(`/api/channels/${bridesmaidsChannel.id}/messages`)
      .set('Cookie', cookie);
    expect(res.status).toBe(404);
  });

  it('a Groomsman cannot read a Bridesmaids-only announcement', async () => {
    const wedding = await makeWedding();
    const groomsman = await makeMember(wedding.id, { displayName: 'Theo' });
    const admin = await makeMember(wedding.id, { displayName: 'Alex', isAdmin: true });
    const bridesmaids = await prisma.team.create({ data: { weddingId: wedding.id, name: 'Bridesmaids' } });
    const announcement = await prisma.announcement.create({
      data: { weddingId: wedding.id, title: 'Shower', body: 'Details', authorId: admin.id },
    });
    await prisma.announcementTeam.create({ data: { announcementId: announcement.id, teamId: bridesmaids.id } });

    const cookie = await sessionCookieFor(groomsman.id);
    const res = await request(app).get('/api/announcements').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.find((a: any) => a.id === announcement.id)).toBeUndefined();
  });

  it('a Bridesmaid never receives a Groomsmen-only event', async () => {
    const wedding = await makeWedding();
    const bridesmaid = await makeMember(wedding.id, { displayName: 'Maya' });
    const groomsmen = await prisma.team.create({ data: { weddingId: wedding.id, name: 'Groomsmen' } });
    const event = await prisma.event.create({
      data: {
        weddingId: wedding.id,
        day: '2030-01-01',
        startMinutes: 600,
        startTime: '10:00 AM',
        title: 'Groomsmen brunch',
        visibleToAll: false,
      },
    });
    await prisma.eventTeam.create({ data: { eventId: event.id, teamId: groomsmen.id } });

    const cookie = await sessionCookieFor(bridesmaid.id);
    const res = await request(app).get('/api/events?scope=mine').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.events.find((e: any) => e.id === event.id)).toBeUndefined();
  });

  it('only admins and music masters can change a song status', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id, { displayName: 'Rosa' });
    const musicMaster = await makeMember(wedding.id, { displayName: 'Jonah', isMusicMaster: true });
    const admin = await makeMember(wedding.id, { displayName: 'Alex', isAdmin: true });
    const song = await prisma.song.create({
      data: { weddingId: wedding.id, title: 'Song', suggestedById: member.id },
    });

    const memberCookie = await sessionCookieFor(member.id);
    const resMember = await request(app)
      .patch(`/api/songs/${song.id}`)
      .set('Cookie', memberCookie)
      .send({ status: 'must' });
    expect(resMember.status).toBe(403);

    const mmCookie = await sessionCookieFor(musicMaster.id);
    const resMm = await request(app)
      .patch(`/api/songs/${song.id}`)
      .set('Cookie', mmCookie)
      .send({ status: 'must' });
    expect(resMm.status).toBe(200);

    const adminCookie = await sessionCookieFor(admin.id);
    const resAdmin = await request(app)
      .patch(`/api/songs/${song.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'dnp' });
    expect(resAdmin.status).toBe(200);
  });

  it('only admins can post announcements, add events, and assign tasks', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id, { displayName: 'Rosa' });
    const cookie = await sessionCookieFor(member.id);

    const team = await prisma.team.create({ data: { weddingId: wedding.id, name: 'Everyone team' } });

    const announcementRes = await request(app)
      .post('/api/announcements')
      .set('Cookie', cookie)
      .send({ title: 'Hi', body: 'Hello', teamIds: [team.id] });
    expect(announcementRes.status).toBe(403);

    const eventRes = await request(app)
      .post('/api/events')
      .set('Cookie', cookie)
      .send({ day: '2030-01-01', startTime: '3:00 PM', title: 'Thing', visibleToAll: true, teamIds: [] });
    expect(eventRes.status).toBe(403);

    const taskRes = await request(app)
      .post('/api/tasks')
      .set('Cookie', cookie)
      .send({ title: 'Do it', assigneeId: member.id });
    expect(taskRes.status).toBe(403);
  });

  it('a non-admin can only mark their own task done, not edit its title', async () => {
    const wedding = await makeWedding();
    const admin = await makeMember(wedding.id, { displayName: 'Alex', isAdmin: true });
    const assignee = await makeMember(wedding.id, { displayName: 'Rosa' });
    const other = await makeMember(wedding.id, { displayName: 'Theo' });
    const task = await prisma.task.create({
      data: { weddingId: wedding.id, title: 'Pick up cake', assigneeId: assignee.id, createdById: admin.id },
    });

    const otherCookie = await sessionCookieFor(other.id);
    const forbidden = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set('Cookie', otherCookie)
      .send({ done: true });
    expect(forbidden.status).toBe(403);

    const assigneeCookie = await sessionCookieFor(assignee.id);
    const titleChange = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set('Cookie', assigneeCookie)
      .send({ title: 'Renamed' });
    expect(titleChange.status).toBe(403);

    const doneChange = await request(app)
      .patch(`/api/tasks/${task.id}`)
      .set('Cookie', assigneeCookie)
      .send({ done: true });
    expect(doneChange.status).toBe(200);
  });

  it('requires a session for protected routes', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });

  it('a member cannot post to a channel they do not belong to', async () => {
    const wedding = await makeWedding();
    const outsider = await makeMember(wedding.id, { displayName: 'Outsider' });
    const insider = await makeMember(wedding.id, { displayName: 'Insider' });
    const channel = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'Private', kind: 'custom' } });
    await prisma.channelMember.create({ data: { channelId: channel.id, memberId: insider.id } });

    const cookie = await sessionCookieFor(outsider.id);
    const res = await request(app)
      .post(`/api/channels/${channel.id}/messages`)
      .set('Cookie', cookie)
      .send({ body: 'hi', clientId: 'c1' });
    expect(res.status).toBe(404);
  });
});
