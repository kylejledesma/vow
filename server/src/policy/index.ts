/**
 * The single source of truth for authorization. Every route and every socket handler must
 * call these pure functions before touching data; list queries must filter with the same
 * rules rather than fetching everything and filtering client-side.
 */

export interface PolicyMember {
  id: string;
  isAdmin: boolean;
  isMusicMaster: boolean;
  teamIds: string[];
}

export interface PolicyChannel {
  id: string;
  memberIds: string[];
}

export interface PolicyEvent {
  visibleToAll: boolean;
  teamIds: string[];
}

export interface PolicyAnnouncement {
  teamIds: string[];
}

export interface PolicyTask {
  assigneeId: string;
}

function hasOverlap(a: string[], b: string[]): boolean {
  const set = new Set(a);
  return b.some((x) => set.has(x));
}

/** Admins see every event. Everyone else sees events marked visibleToAll, or tagged to one of their teams. */
export function canReadEvent(member: PolicyMember, event: PolicyEvent): boolean {
  if (member.isAdmin) return true;
  if (event.visibleToAll) return true;
  return hasOverlap(member.teamIds, event.teamIds);
}

export function canManageSchedule(member: PolicyMember): boolean {
  return member.isAdmin;
}

/** Admins see every announcement. Everyone else sees it only if one of its audience teams is theirs. */
export function canReadAnnouncement(member: PolicyMember, announcement: PolicyAnnouncement): boolean {
  if (member.isAdmin) return true;
  return hasOverlap(member.teamIds, announcement.teamIds);
}

export function canManageAnnouncements(member: PolicyMember): boolean {
  return member.isAdmin;
}

export function canReadChannel(member: PolicyMember, channel: PolicyChannel): boolean {
  return channel.memberIds.includes(member.id);
}

export function canPostToChannel(member: PolicyMember, channel: PolicyChannel): boolean {
  return canReadChannel(member, channel);
}

export function canManageChannels(member: PolicyMember): boolean {
  return member.isAdmin;
}

/** Admins can always set song status; a non-admin music master can too. Anyone else cannot. */
export function canSetSongStatus(member: PolicyMember): boolean {
  return member.isAdmin || member.isMusicMaster;
}

export function canManageTasks(member: PolicyMember): boolean {
  return member.isAdmin;
}

/** Admins can edit any field. The assignee may change only `done`, which routes enforce by field allowlist. */
export function canTouchTask(member: PolicyMember, task: PolicyTask): boolean {
  return member.isAdmin || task.assigneeId === member.id;
}

export function canSetTaskDoneOnly(member: PolicyMember, task: PolicyTask): boolean {
  return !member.isAdmin && task.assigneeId === member.id;
}

export function canManageMembers(member: PolicyMember): boolean {
  return member.isAdmin;
}

export function canManageVenue(member: PolicyMember): boolean {
  return member.isAdmin;
}

export function canManageTheme(member: PolicyMember): boolean {
  return member.isAdmin;
}

export function canCreateInvite(member: PolicyMember): boolean {
  return member.isAdmin;
}

export function canManageTeams(member: PolicyMember): boolean {
  return member.isAdmin;
}
