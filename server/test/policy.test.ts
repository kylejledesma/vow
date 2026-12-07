import { describe, it, expect } from 'vitest';
import {
  canReadEvent,
  canReadAnnouncement,
  canReadChannel,
  canSetSongStatus,
  canTouchTask,
  canSetTaskDoneOnly,
  canManageSchedule,
  canManageAnnouncements,
  canManageMembers,
  type PolicyMember,
} from '../src/policy/index.js';

function member(overrides: Partial<PolicyMember> = {}): PolicyMember {
  return { id: 'm1', isAdmin: false, isMusicMaster: false, teamIds: [], ...overrides };
}

describe('canReadEvent', () => {
  it('admin sees every event regardless of teams', () => {
    const admin = member({ isAdmin: true, teamIds: [] });
    expect(canReadEvent(admin, { visibleToAll: false, teamIds: ['groomsmen'] })).toBe(true);
  });

  it('member with no teams sees only everyone-events', () => {
    const m = member({ teamIds: [] });
    expect(canReadEvent(m, { visibleToAll: true, teamIds: [] })).toBe(true);
    expect(canReadEvent(m, { visibleToAll: false, teamIds: ['bridesmaids'] })).toBe(false);
  });

  it('member sees an event tagged to one of their teams', () => {
    const m = member({ teamIds: ['bridesmaids'] });
    expect(canReadEvent(m, { visibleToAll: false, teamIds: ['bridesmaids', 'groomsmen'] })).toBe(
      true,
    );
    expect(canReadEvent(m, { visibleToAll: false, teamIds: ['groomsmen'] })).toBe(false);
  });
});

describe('canManageSchedule', () => {
  it('only admins can manage the schedule', () => {
    expect(canManageSchedule(member({ isAdmin: true }))).toBe(true);
    expect(canManageSchedule(member({ isAdmin: false }))).toBe(false);
  });
});

describe('canReadAnnouncement', () => {
  it('admin sees all', () => {
    expect(canReadAnnouncement(member({ isAdmin: true }), { teamIds: ['groomsmen'] })).toBe(true);
  });

  it('member only sees announcements targeting their team', () => {
    const m = member({ teamIds: ['bridesmaids'] });
    expect(canReadAnnouncement(m, { teamIds: ['bridesmaids'] })).toBe(true);
    expect(canReadAnnouncement(m, { teamIds: ['groomsmen'] })).toBe(false);
  });
});

describe('canManageAnnouncements', () => {
  it('only admins', () => {
    expect(canManageAnnouncements(member({ isAdmin: true }))).toBe(true);
    expect(canManageAnnouncements(member({ isAdmin: false }))).toBe(false);
  });
});

describe('canReadChannel', () => {
  it('only members of the channel can read it', () => {
    const m = member({ id: 'm1' });
    expect(canReadChannel(m, { id: 'c1', memberIds: ['m1', 'm2'] })).toBe(true);
    expect(canReadChannel(m, { id: 'c1', memberIds: ['m2'] })).toBe(false);
  });
});

describe('canSetSongStatus', () => {
  it('admin can set song status', () => {
    expect(canSetSongStatus(member({ isAdmin: true, isMusicMaster: false }))).toBe(true);
  });
  it('music master but not admin can set song status', () => {
    expect(canSetSongStatus(member({ isAdmin: false, isMusicMaster: true }))).toBe(true);
  });
  it('plain member cannot set song status', () => {
    expect(canSetSongStatus(member({ isAdmin: false, isMusicMaster: false }))).toBe(false);
  });
});

describe('tasks', () => {
  it('admin can touch any task; assignee can touch their own', () => {
    expect(canTouchTask(member({ isAdmin: true }), { assigneeId: 'other' })).toBe(true);
    expect(canTouchTask(member({ id: 'm1' }), { assigneeId: 'm1' })).toBe(true);
    expect(canTouchTask(member({ id: 'm1' }), { assigneeId: 'other' })).toBe(false);
  });

  it('assignee is restricted to done-only; admin is not', () => {
    expect(canSetTaskDoneOnly(member({ id: 'm1', isAdmin: false }), { assigneeId: 'm1' })).toBe(
      true,
    );
    expect(canSetTaskDoneOnly(member({ id: 'm1', isAdmin: true }), { assigneeId: 'm1' })).toBe(
      false,
    );
  });
});

describe('canManageMembers', () => {
  it('only admins manage members', () => {
    expect(canManageMembers(member({ isAdmin: true }))).toBe(true);
    expect(canManageMembers(member({ isAdmin: false }))).toBe(false);
  });
});
