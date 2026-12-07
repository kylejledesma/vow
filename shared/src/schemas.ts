import { z } from 'zod';

export const uuid = z.string().uuid();

export const TimeString = z
  .string()
  .trim()
  .refine((v) => parseTimeToMinutes(v) !== null, {
    message: 'Enter a time like 3:30 PM or 15:30',
  });

/** Parses "3:30 PM", "3:30pm", "15:30" into minutes since midnight, or null if invalid. */
export function parseTimeToMinutes(input: string): number | null {
  const s = input.trim();
  let m = /^(\d{1,2}):(\d{2})\s*(am|pm|AM|PM)$/.exec(s);
  if (m) {
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const ampm = m[3].toLowerCase();
    if (h < 1 || h > 12 || min > 59) return null;
    if (ampm === 'am') h = h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h + 12;
    return h * 60 + min;
  }
  m = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (m) {
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }
  return null;
}

export function formatMinutesAsTime(mins: number): string {
  let h = Math.floor(mins / 60);
  const min = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(min).padStart(2, '0')} ${ampm}`;
}

export const DayString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Day must be YYYY-MM-DD');

// ---------- Auth ----------

export const SetupSchema = z.object({
  setupToken: z.string().min(1),
  coupleNames: z.string().trim().min(1).max(200),
  weddingName: z.string().trim().min(1).max(200),
  date: DayString,
  venueName: z.string().trim().min(1).max(200),
  timezone: z.string().trim().min(1).max(100),
  adminName: z.string().trim().min(1).max(200),
  adminEmail: z.string().trim().email(),
});

export const JoinSchema = z.object({
  displayName: z.string().trim().min(1).max(200),
  phone: z.string().trim().max(40).optional(),
});

export const RecoverStartSchema = z.object({
  identifier: z.string().trim().min(1).max(200),
});

export const RecoverVerifySchema = z.object({
  identifier: z.string().trim().min(1).max(200),
  code: z.string().trim().regex(/^\d{6}$/),
});

// ---------- Me / members ----------

export const NotifPrefsSchema = z.object({
  chatMessages: z.boolean(),
  announcements: z.boolean(),
  scheduleChanges: z.boolean(),
  taskAssignments: z.boolean(),
});
export type NotifPrefs = z.infer<typeof NotifPrefsSchema>;

export const UpdateMeSchema = z.object({
  displayName: z.string().trim().min(1).max(200).optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().email().max(200).nullable().optional(),
  notifPrefs: NotifPrefsSchema.partial().optional(),
});

export const UpdateMemberSchema = z.object({
  roleTitle: z.string().trim().min(1).max(100).optional(),
  inChargeOf: z.string().trim().max(200).nullable().optional(),
  isAdmin: z.boolean().optional(),
  isMusicMaster: z.boolean().optional(),
  teamIds: z.array(uuid).optional(),
  channelIds: z.array(uuid).optional(),
});

// ---------- Teams / channels ----------

export const CreateTeamSchema = z.object({
  name: z.string().trim().min(1).max(100),
});

export const CreateChannelSchema = z.object({
  name: z.string().trim().min(1).max(100),
  memberIds: z.array(uuid).default([]),
});

export const UpdateChannelSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  memberIds: z.array(uuid).optional(),
});

export const MuteChannelSchema = z.object({ muted: z.boolean() });
export const ReadChannelSchema = z.object({ upTo: z.string().datetime() });

export const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  clientId: z.string().trim().min(1).max(100),
});

// ---------- Invites ----------

export const CreateInviteSchema = z.object({
  inviteeName: z.string().trim().min(1).max(200),
  roleTitle: z.string().trim().min(1).max(100),
  channelIds: z.array(uuid).default([]),
  teamIds: z.array(uuid).default([]),
  isMusicMaster: z.boolean().default(false),
  isAdmin: z.boolean().default(false),
});

// ---------- Announcements ----------

export const CreateAnnouncementSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(4000),
  teamIds: z.array(uuid).min(1, 'Pick at least one audience'),
  pinned: z.boolean().default(false),
  notify: z.boolean().default(false),
});

export const UpdateAnnouncementSchema = CreateAnnouncementSchema.partial();

// ---------- Events ----------

export const CreateEventSchema = z.object({
  day: DayString,
  startTime: TimeString,
  title: z.string().trim().min(1).max(200),
  place: z.string().trim().max(200).default(''),
  leadName: z.string().trim().max(200).default(''),
  leadMemberId: uuid.nullable().optional(),
  visibleToAll: z.boolean().default(false),
  teamIds: z.array(uuid).default([]),
});

export const UpdateEventSchema = CreateEventSchema.partial();

// ---------- Tasks ----------

export const CreateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  dueDate: DayString.nullable().optional(),
  assigneeId: uuid,
});

export const UpdateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  dueDate: DayString.nullable().optional(),
  assigneeId: uuid.optional(),
  done: z.boolean().optional(),
});

// ---------- Songs ----------

export const CreateSongSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().max(200).default(''),
});

export const SongStatusSchema = z.enum(['request', 'must', 'dnp']);
export const UpdateSongSchema = z.object({
  status: SongStatusSchema,
});

// ---------- Venue ----------

export const VenuePinSchema = z.object({
  id: z.string().optional(),
  number: z.number().int().min(1),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  name: z.string().trim().min(1).max(100),
  note: z.string().trim().max(500).default(''),
  leadMemberId: uuid.nullable().optional(),
});

export const UpdatePinsSchema = z.object({
  pins: z.array(VenuePinSchema),
});

// ---------- Theme ----------

export const UpdateThemeSchema = z.object({
  accent: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/),
  bg: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/),
  paletteKey: z.string().trim().max(50),
});

// ---------- Push ----------

export const PushSubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
});

// ---------- Error shape ----------

export interface ApiError {
  error: { code: string; message: string };
}
