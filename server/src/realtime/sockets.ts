import type { Server, Socket } from 'socket.io';
import { prisma } from '../db.js';
import { resolveSession } from '../lib/sessions.js';
import { canPostToChannel } from '../policy/index.js';
import { SESSION_COOKIE } from '../lib/sessions.js';

function parseCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export function registerSocketHandlers(io: Server) {
  io.use(async (socket, next) => {
    const token = parseCookie(socket.handshake.headers.cookie, SESSION_COOKIE);
    if (!token) return next(new Error('unauthorized'));
    // Reuse resolveSession's logic via a minimal fake request.
    const fakeReq = { cookies: { [SESSION_COOKIE]: token } } as any;
    const member = await resolveSession(fakeReq);
    if (!member) return next(new Error('unauthorized'));
    socket.data.member = member;
    next();
  });

  io.on('connection', (socket: Socket) => {
    const member = socket.data.member;
    // Register listeners before awaiting room joins: Socket.IO drops any
    // event a client sends before its handler exists, so a client that emits
    // right after connecting could otherwise race ahead of this setup.
    const joined = joinRooms(socket, member.id);
    socket.on('message:send', async (payload, ack) => {
      try {
        const { channelId, body, clientId } = payload ?? {};
        if (!channelId || !body || !clientId) {
          return ack?.({ ok: false, error: 'Invalid message' });
        }
        await joined;
        const channelMembers = await prisma.channelMember.findMany({ where: { channelId } });
        const memberIds = channelMembers.map((m) => m.memberId);
        if (
          !canPostToChannel(
            { id: member.id, isAdmin: member.isAdmin, isMusicMaster: member.isMusicMaster, teamIds: [] },
            { id: channelId, memberIds },
          )
        ) {
          return ack?.({ ok: false, error: 'Not allowed' });
        }
        const message = await prisma.message.upsert({
          where: { channelId_clientId: { channelId, clientId } },
          create: { channelId, memberId: member.id, body: String(body).slice(0, 4000), clientId },
          update: {},
          include: { member: { select: { displayName: true } } },
        });
        const out = {
          id: message.id,
          channelId: message.channelId,
          memberId: message.memberId,
          memberName: message.member.displayName,
          body: message.body,
          clientId: message.clientId,
          createdAt: message.createdAt,
        };
        io.to(`channel:${channelId}`).emit('message:new', out);
        ack?.({ ok: true, message: out });
      } catch (err) {
        ack?.({ ok: false, error: 'Server error' });
      }
    });

    socket.on('channel:read', async (payload) => {
      const { channelId, upTo } = payload ?? {};
      if (!channelId || !upTo) return;
      await joined;
      const membership = await prisma.channelMember.findUnique({
        where: { channelId_memberId: { channelId, memberId: member.id } },
      });
      if (!membership) return;
      await prisma.channelMember.update({
        where: { channelId_memberId: { channelId, memberId: member.id } },
        data: { lastReadAt: new Date(upTo) },
      });
    });
  });
}

async function joinRooms(socket: Socket, memberId: string) {
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) return;
  socket.join('wedding');
  socket.join(`member:${memberId}`);
  const channels = await prisma.channelMember.findMany({ where: { memberId } });
  for (const c of channels) socket.join(`channel:${c.channelId}`);

  socket.on('disconnect', () => {
    // sockets leave rooms automatically on disconnect
  });
}

export async function rejoinRoomsForMember(io: Server, memberId: string) {
  const sockets = await io.in(`member:${memberId}`).fetchSockets();
  for (const s of sockets) {
    const rooms = [...s.rooms].filter((r) => r.startsWith('channel:'));
    for (const r of rooms) s.leave(r);
    const channels = await prisma.channelMember.findMany({ where: { memberId } });
    for (const c of channels) s.join(`channel:${c.channelId}`);
  }
}
