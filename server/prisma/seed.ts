import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const prisma = new PrismaClient();

function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
<rect width="800" height="600" fill="#FAF8F5"/>
<rect x="40" y="40" width="300" height="220" fill="#E8E4DD" stroke="#2F5D50" stroke-width="2"/>
<text x="60" y="70" font-family="sans-serif" font-size="18" fill="#2F5D50">LAWN</text>
<rect x="360" y="40" width="280" height="140" fill="none" stroke="#2F5D50" stroke-width="2"/>
<text x="380" y="70" font-family="sans-serif" font-size="18" fill="#2F5D50">TERRACE</text>
<rect x="40" y="300" width="400" height="240" fill="none" stroke="#2F5D50" stroke-width="2" stroke-dasharray="6,4"/>
<text x="60" y="330" font-family="sans-serif" font-size="18" fill="#2F5D50">MAIN HALL</text>
<rect x="470" y="300" width="160" height="110" fill="none" stroke="#2F5D50" stroke-width="2"/>
<text x="490" y="330" font-family="sans-serif" font-size="16" fill="#2F5D50">KITCHEN</text>
<rect x="470" y="430" width="160" height="110" fill="none" stroke="#2F5D50" stroke-width="2"/>
<text x="480" y="460" font-family="sans-serif" font-size="14" fill="#2F5D50">RESTROOMS</text>
</svg>`;

async function main() {
  const existing = await prisma.wedding.findFirst();
  if (existing) {
    console.log('A wedding already exists; skipping seed. Delete the database to reseed.');
    return;
  }

  const wedding = await prisma.wedding.create({
    data: {
      name: 'Alex & Sam',
      coupleNames: 'Alex & Sam',
      date: '2027-06-12',
      venueName: 'The Orchard House',
      timezone: 'America/Denver',
      themeAccent: '#2F5D50',
      themeBg: '#FAF8F5',
      themePaletteKey: 'sage',
    },
  });

  const [bridesmaids, groomsmen, catering] = await Promise.all([
    prisma.team.create({ data: { weddingId: wedding.id, name: 'Bridesmaids' } }),
    prisma.team.create({ data: { weddingId: wedding.id, name: 'Groomsmen' } }),
    prisma.team.create({ data: { weddingId: wedding.id, name: 'Catering & setup' } }),
  ]);

  const everyone = await prisma.channel.create({ data: { weddingId: wedding.id, name: 'Everyone', kind: 'all' } });
  const bridesmaidsCh = await prisma.channel.create({
    data: { weddingId: wedding.id, name: 'Bridesmaids', kind: 'team' },
  });
  const groomsmenCh = await prisma.channel.create({
    data: { weddingId: wedding.id, name: 'Groomsmen', kind: 'team' },
  });
  const showerCh = await prisma.channel.create({
    data: { weddingId: wedding.id, name: 'Shower planning', kind: 'custom' },
  });
  const cateringCh = await prisma.channel.create({
    data: { weddingId: wedding.id, name: 'Catering & setup', kind: 'team' },
  });

  const alex = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'alex@example.com',
      displayName: 'Alex',
      roleTitle: 'Couple',
      inChargeOf: 'Final decisions',
      isAdmin: true,
    },
  });
  const priya = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'priya@example.com',
      displayName: 'Priya',
      roleTitle: 'Planner',
      inChargeOf: 'Day-of coordination',
      isAdmin: true,
    },
  });
  const maya = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'maya@example.com',
      displayName: 'Maya',
      roleTitle: 'Maid of Honor',
      inChargeOf: 'Shower, bridesmaids',
    },
  });
  const theo = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'theo@example.com',
      displayName: 'Theo',
      roleTitle: 'Groomsman',
      inChargeOf: 'Suit pickup',
    },
  });
  const jonah = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'jonah@example.com',
      displayName: 'Jonah',
      roleTitle: 'Best man',
      inChargeOf: 'Playlist, DJ liaison',
      isMusicMaster: true,
    },
  });
  const rosa = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'rosa@example.com',
      displayName: 'Rosa',
      roleTitle: 'Family helper',
      inChargeOf: 'Catering & setup',
    },
  });
  const dan = await prisma.member.create({
    data: {
      weddingId: wedding.id,
      email: 'dan@example.com',
      displayName: 'Dan',
      roleTitle: 'Family helper',
      inChargeOf: 'Emcee',
    },
  });

  // Team memberships
  await prisma.teamMember.createMany({
    data: [
      { teamId: bridesmaids.id, memberId: maya.id },
      { teamId: groomsmen.id, memberId: theo.id },
      { teamId: groomsmen.id, memberId: jonah.id },
      { teamId: catering.id, memberId: rosa.id },
    ],
  });

  // Channel memberships
  const everyoneMembers = [alex, priya, maya, theo, jonah, rosa, dan];
  await prisma.channelMember.createMany({
    data: everyoneMembers.map((m) => ({ channelId: everyone.id, memberId: m.id })),
  });
  await prisma.channelMember.createMany({
    data: [alex, priya, maya].map((m) => ({ channelId: bridesmaidsCh.id, memberId: m.id })),
  });
  await prisma.channelMember.createMany({
    data: [alex, priya, theo, jonah].map((m) => ({ channelId: groomsmenCh.id, memberId: m.id })),
  });
  await prisma.channelMember.createMany({
    data: [alex, priya, maya].map((m) => ({ channelId: showerCh.id, memberId: m.id })),
  });
  await prisma.channelMember.createMany({
    data: [alex, priya, rosa].map((m) => ({ channelId: cateringCh.id, memberId: m.id })),
  });

  // Sample chat messages
  await prisma.message.createMany({
    data: [
      {
        channelId: everyone.id,
        memberId: priya.id,
        body: 'Welcome all. Pinned items live on Home, chat is for chatting.',
        clientId: 'seed-1',
      },
      {
        channelId: everyone.id,
        memberId: maya.id,
        body: 'So excited. Any dress code updates?',
        clientId: 'seed-2',
      },
      {
        channelId: everyone.id,
        memberId: alex.id,
        body: 'Garden formal. Details are pinned on Home.',
        clientId: 'seed-3',
      },
      {
        channelId: everyone.id,
        memberId: dan.id,
        body: 'Happy to emcee. Send me the toast order.',
        clientId: 'seed-4',
      },
      {
        channelId: bridesmaidsCh.id,
        memberId: maya.id,
        body: 'Fittings are booked for the 14th.',
        clientId: 'seed-5',
      },
      {
        channelId: groomsmenCh.id,
        memberId: theo.id,
        body: 'Suit pickup moves to Friday.',
        clientId: 'seed-6',
      },
      {
        channelId: showerCh.id,
        memberId: maya.id,
        body: 'Venue deposit is paid.',
        clientId: 'seed-7',
      },
      {
        channelId: cateringCh.id,
        memberId: rosa.id,
        body: 'Ice arrives at noon.',
        clientId: 'seed-8',
      },
    ],
  });

  // Announcements
  const parking = await prisma.announcement.create({
    data: {
      weddingId: wedding.id,
      title: 'Parking & arrival',
      body: 'Park in the north lot. Shuttles run from 3:30 PM.',
      authorId: priya.id,
      pinned: true,
      notify: false,
    },
  });
  const dressCode = await prisma.announcement.create({
    data: {
      weddingId: wedding.id,
      title: 'Dress code: garden formal',
      body: 'Bring flats for the lawn. Rain plan moves everything to the main hall.',
      authorId: alex.id,
      pinned: true,
      notify: false,
    },
  });
  for (const a of [parking, dressCode]) {
    await prisma.announcementTeam.createMany({
      data: [bridesmaids, groomsmen, catering].map((t) => ({ announcementId: a.id, teamId: t.id })),
    });
  }

  // Events
  function makeEvent(data: {
    day: string;
    startTime: string;
    startMinutes: number;
    title: string;
    place: string;
    leadName: string;
    leadMemberId?: string;
    visibleToAll: boolean;
    teamIds: string[];
  }) {
    return data;
  }

  const eventDefs = [
    makeEvent({
      day: '2027-06-11',
      startTime: '6:30 PM',
      startMinutes: 18 * 60 + 30,
      title: 'Rehearsal dinner',
      place: 'Olive & Fig, Main St',
      leadName: 'Priya',
      leadMemberId: priya.id,
      visibleToAll: false,
      teamIds: [bridesmaids.id, groomsmen.id],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '8:30 AM',
      startMinutes: 8 * 60 + 30,
      title: 'Hair & makeup',
      place: 'Bridal suite',
      leadName: 'Maya',
      leadMemberId: maya.id,
      visibleToAll: false,
      teamIds: [bridesmaids.id],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '10:30 AM',
      startMinutes: 10 * 60 + 30,
      title: 'Suit-up & breakfast',
      place: "Groom's suite",
      leadName: 'Jonah',
      leadMemberId: jonah.id,
      visibleToAll: false,
      teamIds: [groomsmen.id],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '11:00 AM',
      startMinutes: 11 * 60,
      title: 'Venue setup',
      place: 'Garden terrace',
      leadName: 'Rosa',
      leadMemberId: rosa.id,
      visibleToAll: false,
      teamIds: [catering.id],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '1:00 PM',
      startMinutes: 13 * 60,
      title: 'Catering arrives',
      place: 'Service entrance',
      leadName: 'Rosa',
      leadMemberId: rosa.id,
      visibleToAll: false,
      teamIds: [catering.id],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '3:00 PM',
      startMinutes: 15 * 60,
      title: 'Portraits',
      place: 'Orchard path',
      leadName: 'Photographer',
      visibleToAll: true,
      teamIds: [],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '4:30 PM',
      startMinutes: 16 * 60 + 30,
      title: 'Ceremony',
      place: 'Ceremony lawn',
      leadName: 'Priya',
      leadMemberId: priya.id,
      visibleToAll: true,
      teamIds: [],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '5:30 PM',
      startMinutes: 17 * 60 + 30,
      title: 'Cocktail hour',
      place: 'Terrace',
      leadName: 'Dan',
      leadMemberId: dan.id,
      visibleToAll: true,
      teamIds: [],
    }),
    makeEvent({
      day: '2027-06-12',
      startTime: '6:30 PM',
      startMinutes: 18 * 60 + 30,
      title: 'Reception & dancing',
      place: 'Main hall',
      leadName: 'Dan',
      leadMemberId: dan.id,
      visibleToAll: true,
      teamIds: [],
    }),
  ];

  for (const e of eventDefs) {
    const created = await prisma.event.create({
      data: {
        weddingId: wedding.id,
        day: e.day,
        startMinutes: e.startMinutes,
        startTime: e.startTime,
        title: e.title,
        place: e.place,
        leadName: e.leadName,
        leadMemberId: e.leadMemberId ?? null,
        visibleToAll: e.visibleToAll,
      },
    });
    if (e.teamIds.length > 0) {
      await prisma.eventTeam.createMany({ data: e.teamIds.map((teamId) => ({ eventId: created.id, teamId })) });
    }
  }

  // Tasks
  await prisma.task.createMany({
    data: [
      {
        weddingId: wedding.id,
        title: 'Collect shower RSVPs',
        dueDate: '2026-12-01',
        assigneeId: maya.id,
        createdById: alex.id,
        done: true,
        doneAt: new Date(),
      },
      {
        weddingId: wedding.id,
        title: 'Confirm suit pickup times',
        dueDate: '2026-12-05',
        assigneeId: theo.id,
        createdById: alex.id,
      },
      {
        weddingId: wedding.id,
        title: 'Send DJ the must-play list',
        dueDate: '2026-12-10',
        assigneeId: jonah.id,
        createdById: alex.id,
      },
      {
        weddingId: wedding.id,
        title: 'Confirm menu quantities',
        dueDate: '2026-12-12',
        assigneeId: rosa.id,
        createdById: alex.id,
      },
      {
        weddingId: wedding.id,
        title: 'Approve master schedule',
        dueDate: '2026-12-03',
        assigneeId: alex.id,
        createdById: priya.id,
      },
      {
        weddingId: wedding.id,
        title: 'Run toast order with emcee',
        dueDate: '2027-06-10',
        assigneeId: dan.id,
        createdById: alex.id,
      },
      {
        weddingId: wedding.id,
        title: 'Pick up the cake',
        dueDate: '2027-06-11',
        assigneeId: rosa.id,
        createdById: alex.id,
      },
    ],
  });

  // Songs
  await prisma.song.createMany({
    data: [
      { weddingId: wedding.id, title: 'September', artist: 'Earth, Wind & Fire', suggestedById: jonah.id, status: 'must' },
      { weddingId: wedding.id, title: 'Dancing Queen', artist: 'ABBA', suggestedById: jonah.id, status: 'must' },
      { weddingId: wedding.id, title: "Don't Stop Believin'", artist: 'Journey', suggestedById: theo.id, status: 'request' },
      { weddingId: wedding.id, title: 'Mr. Brightside', artist: 'The Killers', suggestedById: maya.id, status: 'request' },
      { weddingId: wedding.id, title: 'Shout', artist: 'The Isley Brothers', suggestedById: dan.id, status: 'request' },
      { weddingId: wedding.id, title: 'Cha Cha Slide', artist: 'DJ Casper', suggestedById: jonah.id, status: 'dnp' },
      { weddingId: wedding.id, title: 'Chicken Dance', artist: 'Werner Thomas', suggestedById: jonah.id, status: 'dnp' },
    ],
  });

  // Venue placeholder
  const uploadsDir = path.resolve(process.cwd(), 'uploads', 'venue', wedding.id);
  await fs.mkdir(uploadsDir, { recursive: true });
  const svgPath = path.join(uploadsDir, 'placeholder.svg');
  await fs.writeFile(svgPath, PLACEHOLDER_SVG);

  const venue = await prisma.venue.create({
    data: {
      weddingId: wedding.id,
      name: 'The Orchard House floor plan',
      sourceFilePath: `/uploads/venue/${wedding.id}/placeholder.svg`,
      renderedImagePath: `/uploads/venue/${wedding.id}/placeholder.svg`,
    },
  });
  await prisma.venuePin.createMany({
    data: [
      { venueId: venue.id, number: 1, x: 22, y: 20, name: 'Ceremony lawn', note: 'Aisle runs east to west. Chairs set by 3:30 PM.', leadMemberId: priya.id },
      { venueId: venue.id, number: 2, x: 62, y: 18, name: 'Terrace', note: 'Cocktail hour staging.', leadMemberId: dan.id },
      { venueId: venue.id, number: 3, x: 30, y: 60, name: 'Main hall', note: 'Reception & dancing.', leadMemberId: dan.id },
      { venueId: venue.id, number: 4, x: 68, y: 58, name: 'Kitchen', note: 'Catering staging only.', leadMemberId: rosa.id },
      { venueId: venue.id, number: 5, x: 68, y: 80, name: 'Restrooms', note: 'Signage near main hall entrance.' },
    ],
  });

  // Pending invite
  const inviteToken = crypto.randomBytes(32).toString('base64url');
  await prisma.invite.create({
    data: {
      weddingId: wedding.id,
      tokenHash: sha256(inviteToken),
      inviteeName: 'Sam’s cousin Lee',
      roleTitle: 'Vendor',
      presetChannelIds: [everyone.id],
      presetTeamIds: [],
      isMusicMaster: false,
      isAdmin: false,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  console.log('Seed complete.');
  console.log(`Sample invite link: /join/${inviteToken}`);
  console.log('Dev logins: /dev/login/alex, /maya, /theo, /rosa, /jonah (ENABLE_DEV_LOGIN=true)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
