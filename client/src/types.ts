export interface Me {
  member: {
    id: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    roleTitle: string;
    inChargeOf: string | null;
    isAdmin: boolean;
    isMusicMaster: boolean;
    notifPrefs: {
      chatMessages: boolean;
      announcements: boolean;
      scheduleChanges: boolean;
      taskAssignments: boolean;
    };
  };
  wedding: {
    id: string;
    name: string;
    coupleNames: string;
    date: string;
    venueName: string;
    timezone: string;
    theme: { accent: string; bg: string; paletteKey: string };
  };
  unreadByChannel: Record<string, number>;
}

export interface Person {
  id: string;
  displayName: string;
  roleTitle: string;
  inChargeOf: string | null;
  email: string | null;
  phone: string | null;
  isAdmin: boolean;
  isMusicMaster: boolean;
}

export interface Team {
  id: string;
  name: string;
}

export interface ChannelSummary {
  id: string;
  name: string;
  kind: string;
  memberCount: number;
  muted: boolean;
  unread: number;
  lastMessagePreview: string | null;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  memberId: string;
  memberName: string;
  body: string;
  clientId: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  authorName: string;
  pinned: boolean;
  notify: boolean;
  createdAt: string;
  teamIds: string[];
  audienceLabel?: string;
}

export interface EventItem {
  id: string;
  day: string;
  startTime: string;
  title: string;
  place: string;
  leadName: string;
  leadMemberId: string | null;
  visibleToAll: boolean;
  teamIds: string[];
}

export interface Task {
  id: string;
  title: string;
  dueDate: string | null;
  assigneeId: string;
  assigneeName?: string;
  done: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  status: 'request' | 'must' | 'dnp';
  suggestedByName?: string;
}

export interface VenuePin {
  id: string;
  number: number;
  x: number;
  y: number;
  name: string;
  note: string;
  leadMemberId: string | null;
}

export interface VenueData {
  id: string;
  name: string;
  imageUrl: string;
  originalUrl: string;
  vectorSvg: string | null;
  pins: VenuePin[];
}

export interface InviteSummary {
  id: string;
  inviteeName: string;
  roleTitle: string;
  status: 'pending' | 'joined' | 'revoked';
  createdAt: string;
  expiresAt: string;
}

export interface InvitePreview {
  coupleNames: string;
  date: string;
  venueName: string;
  roleTitle: string;
  channelCount: number;
  eventCount: number;
}
