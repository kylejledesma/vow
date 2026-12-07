import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { Avatar, LoadingState, ErrorState, EmptyState, Chip, PrimaryButton } from '../../components/Common';
import { useMe } from '../../hooks/useMe';
import type { ChannelSummary, Person } from '../../types';

export function ChatList() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [showCreate, setShowCreate] = useState(false);
  const channels = useQuery({
    queryKey: ['channels'],
    queryFn: () => api.get<ChannelSummary[]>('/channels'),
    refetchInterval: 15000,
  });

  return (
    <div className="px-5 pt-6 pb-4">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-[32px]">Chats</h1>
        {me?.member.isAdmin && (
          <button
            onClick={() => setShowCreate(true)}
            className="text-accent font-semibold text-sm min-h-[44px] px-2"
          >
            + New channel
          </button>
        )}
      </div>
      <p className="text-sm text-muted mb-5">You only see channels you've been added to.</p>

      {channels.isLoading && <LoadingState />}
      {channels.isError && <ErrorState message="Couldn't load your chats." />}
      {channels.data && channels.data.length === 0 && (
        <EmptyState title="No chats yet" body="An admin will add you to channels as the wedding gets closer." />
      )}

      <div className="flex flex-col gap-3">
        {channels.data?.map((c) => (
          <button
            key={c.id}
            onClick={() => navigate(`/chat/${c.id}`)}
            className="w-full flex items-center gap-3 bg-surface border border-line rounded-card p-4 text-left"
          >
            <Avatar name={c.name} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{c.name}</p>
              <p className="text-sm text-muted truncate">{c.lastMessagePreview ?? 'No messages yet'}</p>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-xs text-muted">{c.memberCount} people</span>
              {c.unread > 0 && (
                <span className="bg-accent text-white text-[11px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {c.unread}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {showCreate && <NewChannelSheet onClose={() => setShowCreate(false)} />}
    </div>
  );
}

function NewChannelSheet({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const people = useQuery({ queryKey: ['people'], queryFn: () => api.get<Person[]>('/people') });
  const [name, setName] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function toggle(id: string) {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  }

  async function submit() {
    setSubmitting(true);
    try {
      await api.post('/channels', { name, memberIds });
      await qc.invalidateQueries({ queryKey: ['channels'] });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-end z-40" onClick={onClose}>
      <div
        className="bg-bg w-full max-w-[480px] mx-auto rounded-t-2xl px-5 pt-5 pb-[calc(1.25rem+var(--safe-bottom))] max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-semibold mb-4">New channel</h2>
        <label htmlFor="channel-name" className="text-sm font-medium mb-2 block">
          Name
        </label>
        <input
          id="channel-name"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-4"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Shower planning"
        />
        <p className="text-sm font-medium mb-2">Members</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {people.data?.map((p) => (
            <Chip key={p.id} selected={memberIds.includes(p.id)} onClick={() => toggle(p.id)}>
              {p.displayName}
            </Chip>
          ))}
        </div>
        <PrimaryButton onClick={submit} disabled={!name.trim() || submitting}>
          {submitting ? 'Creating…' : 'Create channel'}
        </PrimaryButton>
      </div>
    </div>
  );
}
