import { afterAll, afterEach, beforeEach, describe, it, expect } from 'vitest';
import http from 'node:http';
import { Server } from 'socket.io';
import { io as ioClient, type Socket as ClientSocket } from 'socket.io-client';
import { prisma } from '../src/db.js';
import { setIo } from '../src/realtime/io.js';
import { registerSocketHandlers, rejoinRoomsForMember } from '../src/realtime/sockets.js';
import { SESSION_COOKIE } from '../src/lib/sessions.js';
import { randomToken, sha256 } from '../src/lib/tokens.js';
import { makeWedding, makeMember, cleanupDatabase } from './helpers.js';

let server: http.Server;
let io: Server;
let port: number;

async function connectAs(memberId: string): Promise<ClientSocket> {
  const token = randomToken();
  await prisma.session.create({
    data: { memberId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 1000 * 60 * 60) },
  });
  const socket = ioClient(`http://localhost:${port}`, {
    extraHeaders: { cookie: `${SESSION_COOKIE}=${token}` },
    transports: ['websocket'],
  });
  await new Promise<void>((resolve, reject) => {
    socket.on('connect', () => resolve());
    socket.on('connect_error', reject);
  });
  return socket;
}

describe('sockets', () => {
  beforeEach(async () => {
    await cleanupDatabase();
    server = http.createServer();
    io = new Server(server);
    setIo(io);
    registerSocketHandlers(io);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    port = (server.address() as any).port;
  });

  afterEach(async () => {
    io.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  afterAll(async () => {
    await cleanupDatabase();
    await prisma.$disconnect();
  });

  it('a message reaches only members of its channel', async () => {
    const wedding = await makeWedding();
    const inChannel = await makeMember(wedding.id, { displayName: 'In' });
    const outOfChannel = await makeMember(wedding.id, { displayName: 'Out' });
    const channel = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'Private', kind: 'custom' } });
    await prisma.channelMember.create({ data: { channelId: channel.id, memberId: inChannel.id } });

    const inSocket = await connectAs(inChannel.id);
    const outSocket = await connectAs(outOfChannel.id);

    const received: any[] = [];
    inSocket.on('message:new', (m) => received.push(m));
    const outsiderReceived: any[] = [];
    outSocket.on('message:new', (m) => outsiderReceived.push(m));

    const ack = await new Promise<any>((resolve) => {
      inSocket.emit('message:send', { channelId: channel.id, body: 'hi', clientId: 'c1' }, resolve);
    });
    expect(ack.ok).toBe(true);

    await new Promise((r) => setTimeout(r, 100));
    expect(received.length).toBe(1);
    expect(outsiderReceived.length).toBe(0);

    inSocket.close();
    outSocket.close();
  });

  it('repeated clientId does not duplicate the message', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id);
    const channel = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'C', kind: 'custom' } });
    await prisma.channelMember.create({ data: { channelId: channel.id, memberId: member.id } });

    const socket = await connectAs(member.id);
    await new Promise<void>((resolve) => {
      socket.emit('message:send', { channelId: channel.id, body: 'one', clientId: 'dup' }, () => resolve());
    });
    await new Promise<void>((resolve) => {
      socket.emit('message:send', { channelId: channel.id, body: 'one again', clientId: 'dup' }, () => resolve());
    });

    const count = await prisma.message.count({ where: { channelId: channel.id } });
    expect(count).toBe(1);
    socket.close();
  });

  it('access:changed rejoins the member to their current channels', async () => {
    const wedding = await makeWedding();
    const member = await makeMember(wedding.id);
    const channelA = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'A', kind: 'custom' } });
    const channelB = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'B', kind: 'custom' } });
    await prisma.channelMember.create({ data: { channelId: channelA.id, memberId: member.id } });

    const socket = await connectAs(member.id);
    await new Promise((r) => setTimeout(r, 50));

    // Membership changes: member moves from channel A to channel B.
    await prisma.channelMember.deleteMany({ where: { memberId: member.id } });
    await prisma.channelMember.create({ data: { channelId: channelB.id, memberId: member.id } });
    await rejoinRoomsForMember(io, member.id);

    const receivedInB: any[] = [];
    socket.on('message:new', (m) => receivedInB.push(m));
    io.to(`channel:${channelB.id}`).emit('message:new', { test: true });
    await new Promise((r) => setTimeout(r, 100));
    expect(receivedInB.length).toBe(1);

    socket.close();
  });
});
