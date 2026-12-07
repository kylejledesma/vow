import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { Chip, PrimaryButton, Switch, LoadingState } from '../components/Common';
import type { Team } from '../types';

export function PostAnnouncement() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const teams = useQuery({ queryKey: ['teams'], queryFn: () => api.get<Team[]>('/teams') });
  const people = useQuery({ queryKey: ['people'], queryFn: () => api.get<{ id: string }[]>('/people') });

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [pinned, setPinned] = useState(true);
  const [notify, setNotify] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (teams.isLoading) return <LoadingState />;
  const allTeams = teams.data ?? [];
  const everyoneSelected = allTeams.length > 0 && selectedTeamIds.length === allTeams.length;

  function toggleEveryone() {
    setSelectedTeamIds(everyoneSelected ? [] : allTeams.map((t) => t.id));
  }
  function toggleTeam(id: string) {
    setSelectedTeamIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  const canPost = title.trim().length > 0 && selectedTeamIds.length > 0;

  async function submit() {
    setSubmitting(true);
    try {
      await api.post('/announcements', { title, body, teamIds: selectedTeamIds, pinned, notify });
      await qc.invalidateQueries({ queryKey: ['announcements'] });
      navigate('/home', { state: { toast: 'Announcement posted' } });
    } finally {
      setSubmitting(false);
    }
  }

  const reachCount = people.data?.length ?? 0;

  return (
    <div className="px-5 pt-5 pb-8">
      <div className="flex items-center justify-between mb-6">
        <button onClick={() => navigate(-1)} className="text-muted min-h-[44px]">
          Cancel
        </button>
        <h1 className="font-semibold">New announcement</h1>
        <div className="w-[44px]" />
      </div>

      <label className="text-sm font-medium mb-2 block" htmlFor="title">
        Title
      </label>
      <input
        id="title"
        className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-5"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Shuttle times updated"
      />

      <label className="text-sm font-medium mb-2 block" htmlFor="body">
        Message
      </label>
      <textarea
        id="body"
        className="w-full rounded-card border border-line-strong px-4 py-3 mb-5 min-h-[110px]"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Shuttles now run every 15 minutes starting at 3:30 PM."
      />

      <p className="text-sm font-medium mb-3">Who sees this (pick one or more)</p>
      <div className="flex flex-wrap gap-2 mb-6">
        <Chip selected={everyoneSelected} onClick={toggleEveryone}>
          Everyone
        </Chip>
        {allTeams.map((t) => (
          <Chip key={t.id} selected={selectedTeamIds.includes(t.id)} onClick={() => toggleTeam(t.id)}>
            {t.name}
          </Chip>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-card divide-y divide-line mb-4">
        <div className="flex items-center justify-between p-4">
          <div>
            <p className="font-medium">Pin to Home</p>
            <p className="text-sm text-muted">Stays at the top until you unpin it</p>
          </div>
          <Switch checked={pinned} onChange={setPinned} label="Pin to Home" />
        </div>
        <div className="flex items-center justify-between p-4">
          <div>
            <p className="font-medium">Send a push notification</p>
            <p className="text-sm text-muted">Skip it for low-priority updates</p>
          </div>
          <Switch checked={notify} onChange={setNotify} label="Send a push notification" />
        </div>
      </div>

      <p className="text-sm text-muted mb-6">
        {selectedTeamIds.length === 0
          ? 'Pick an audience to see how many people this reaches.'
          : `Reaches up to ${reachCount} people${
              everyoneSelected ? '' : ` (${allTeams.filter((t) => selectedTeamIds.includes(t.id)).map((t) => t.name).join(' + ')})`
            }${notify ? ' with a notification.' : '.'}`}
      </p>

      <PrimaryButton onClick={submit} disabled={!canPost || submitting}>
        {submitting ? 'Posting…' : 'Post announcement'}
      </PrimaryButton>
    </div>
  );
}
