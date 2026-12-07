import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ROLE_PRESETS } from '@party/shared';
import { api } from '../api/client';
import { BackHeader, Chip, PrimaryButton, LoadingState } from '../components/Common';
import type { Team, ChannelSummary, EventItem } from '../types';

export function InviteSomeone() {
  const qc = useQueryClient();
  const teams = useQuery({ queryKey: ['teams'], queryFn: () => api.get<Team[]>('/teams') });
  const channels = useQuery({ queryKey: ['channels'], queryFn: () => api.get<ChannelSummary[]>('/channels') });
  const events = useQuery({
    queryKey: ['events', 'all'],
    queryFn: () => api.get<{ events: EventItem[] }>('/events?scope=all'),
  });

  const [presetKey, setPresetKey] = useState<string>('maid-of-honor');
  const [inviteeName, setInviteeName] = useState('');
  const [roleTitle, setRoleTitle] = useState('Maid of Honor');
  const [channelIds, setChannelIds] = useState<string[]>([]);
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [isMusicMaster, setIsMusicMaster] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [result, setResult] = useState<{ url: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (teams.isLoading || channels.isLoading || events.isLoading) return <LoadingState />;

  function applyPreset(key: string) {
    const preset = ROLE_PRESETS.find((p) => p.key === key);
    if (!preset) return;
    setPresetKey(key);
    setRoleTitle(preset.roleTitle);
    setIsMusicMaster(preset.isMusicMaster);
    setIsAdmin(preset.isAdmin);
    setChannelIds(
      (channels.data ?? []).filter((c) => (preset.channels as readonly string[]).includes(c.name)).map((c) => c.id),
    );
    setTeamIds((teams.data ?? []).filter((t) => (preset.teams as readonly string[]).includes(t.name)).map((t) => t.id));
  }

  function toggleChannel(id: string) {
    setChannelIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }
  function toggleTeam(id: string) {
    setTeamIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  const visibleEventCount = (events.data?.events ?? []).filter(
    (e) => e.visibleToAll || e.teamIds.some((t) => teamIds.includes(t)),
  ).length;
  const totalEvents = events.data?.events.length ?? 0;

  async function submit() {
    setSubmitting(true);
    try {
      const res = await api.post<{ id: string; url: string }>('/invites', {
        inviteeName,
        roleTitle,
        channelIds,
        teamIds,
        isMusicMaster,
        isAdmin,
      });
      await qc.invalidateQueries({ queryKey: ['invites'] });
      setResult({ url: res.url });
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <InviteResult
        url={result.url}
        roleTitle={roleTitle}
        channelCount={channelIds.length}
        eventCount={visibleEventCount}
        isAdmin={isAdmin}
        isMusicMaster={isMusicMaster}
        onCreateAnother={() => {
          setResult(null);
          setInviteeName('');
        }}
      />
    );
  }

  return (
    <div className="pb-8">
      <BackHeader title="Invite someone" />
      <div className="px-5">
        <label htmlFor="invitee-name" className="text-sm font-medium mb-2 block">Their name</label>
        <input
          id="invitee-name"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-6"
          value={inviteeName}
          onChange={(e) => setInviteeName(e.target.value)}
          placeholder="e.g. Maya Ortiz"
        />

        <p className="text-sm font-medium mb-3">Start from a role</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {ROLE_PRESETS.map((p) => (
            <Chip key={p.key} selected={presetKey === p.key} onClick={() => applyPreset(p.key)}>
              {p.label}
            </Chip>
          ))}
        </div>

        <label htmlFor="invitee-role-title" className="text-sm font-medium mb-2 block">
          Role title (shown on the People list. Rename it for helpers, e.g. Emcee)
        </label>
        <input
          id="invitee-role-title"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-6"
          value={roleTitle}
          onChange={(e) => setRoleTitle(e.target.value)}
        />

        <p className="text-sm font-medium mb-3">Chats they join</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {channels.data?.map((c) => (
            <Chip key={c.id} selected={channelIds.includes(c.id)} onClick={() => toggleChannel(c.id)}>
              {c.name}
            </Chip>
          ))}
        </div>

        <p className="text-sm font-medium mb-3">Schedule they see</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {teams.data?.map((t) => (
            <Chip key={t.id} selected={teamIds.includes(t.id)} onClick={() => toggleTeam(t.id)}>
              {t.name}
            </Chip>
          ))}
        </div>
        <p className="text-sm text-muted mb-6">
          They will see {visibleEventCount} of {totalEvents} events. Shared ones like the
          ceremony are always visible to everyone.
        </p>

        <PrimaryButton onClick={submit} disabled={!inviteeName.trim() || !roleTitle.trim() || submitting}>
          {submitting ? 'Creating…' : 'Create invite'}
        </PrimaryButton>
      </div>
    </div>
  );
}

function InviteResult({
  url,
  roleTitle,
  channelCount,
  eventCount,
  isAdmin,
  isMusicMaster,
  onCreateAnother,
}: {
  url: string;
  roleTitle: string;
  channelCount: number;
  eventCount: number;
  isAdmin: boolean;
  isMusicMaster: boolean;
  onCreateAnother: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const powers = [
    isAdmin && 'Co-admin powers',
    isMusicMaster && 'Music master',
    !isAdmin && !isMusicMaster && 'Standard member',
  ].filter(Boolean);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="pb-8">
      <BackHeader title="Invite link ready" />
      <div className="px-5">
        <div className="bg-surface border border-line rounded-card p-4 mb-6 break-all text-sm text-accent">
          {url}
        </div>
        <div className="bg-surface border border-line rounded-card p-4 mb-6 text-sm">
          <p className="mb-1">
            <span className="font-medium">Role:</span> {roleTitle}
          </p>
          <p className="mb-1">
            <span className="font-medium">Chats:</span> {channelCount}
          </p>
          <p className="mb-1">
            <span className="font-medium">Events:</span> {eventCount}
          </p>
          <p>
            <span className="font-medium">Powers:</span> {powers.join(', ')}
          </p>
        </div>
        <PrimaryButton onClick={copy} className="mb-3">
          {copied ? 'Copied!' : 'Copy link'}
        </PrimaryButton>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="block w-full h-[52px] rounded-card border border-line-strong flex items-center justify-center font-semibold mb-3"
        >
          Preview what they will see
        </a>
        <button onClick={onCreateAnother} className="w-full h-[52px] text-accent font-semibold">
          Create another invite
        </button>
      </div>
    </div>
  );
}
