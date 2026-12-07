import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { LoadingState, ErrorState, EmptyState, PrimaryButton } from '../components/Common';
import type { Song } from '../types';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'must', label: 'Must' },
  { key: 'dnp', label: 'Avoid' },
  { key: 'request', label: 'Requests' },
] as const;

const NEXT_STATUS: Record<Song['status'], Song['status']> = {
  request: 'must',
  must: 'dnp',
  dnp: 'request',
};

export function Music() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all');
  const [showSuggest, setShowSuggest] = useState(false);
  const songs = useQuery({ queryKey: ['songs'], queryFn: () => api.get<Song[]>('/songs') });

  const canTag = !!me?.member.isAdmin || !!me?.member.isMusicMaster;

  async function cycleStatus(song: Song) {
    if (!canTag) return;
    await api.patch(`/songs/${song.id}`, { status: NEXT_STATUS[song.status] });
    qc.invalidateQueries({ queryKey: ['songs'] });
  }

  const visible = (songs.data ?? []).filter((s) => filter === 'all' || s.status === filter);

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h1 className="font-display text-[32px]">Music</h1>
        <button onClick={() => setShowSuggest(true)} className="text-accent font-semibold text-sm min-h-[44px]">
          + Suggest a song
        </button>
      </div>
      <div className="px-5">
        <p className="text-sm text-muted mb-4">
          {canTag ? 'Tap a tag to switch it. Everyone else can suggest.' : 'Admins and the music master set tags.'}
        </p>

        <div className="flex bg-segment rounded-pill p-1 mb-5 w-fit">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`h-9 px-4 rounded-pill text-sm font-medium ${
                filter === f.key ? 'bg-surface shadow-sm' : 'text-muted'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {songs.isLoading && <LoadingState />}
        {songs.isError && <ErrorState message="Couldn't load songs." />}
        {songs.data && visible.length === 0 && (
          <EmptyState title="No songs here yet" body="Suggestions will show up in this list." />
        )}

        <div className="flex flex-col gap-3">
          {visible.map((s) => (
            <div key={s.id} className="flex items-center justify-between bg-surface border border-line rounded-card p-4">
              <div className="min-w-0">
                <p className="font-semibold truncate">{s.title}</p>
                <p className="text-sm text-muted truncate">{s.artist}</p>
              </div>
              <button
                onClick={() => cycleStatus(s)}
                disabled={!canTag}
                className={`rounded-pill px-4 h-9 text-sm font-semibold shrink-0 ml-3 ${statusClasses(s.status)}`}
              >
                {statusLabel(s.status)}
              </button>
            </div>
          ))}
        </div>
      </div>

      {showSuggest && <SuggestSongSheet onClose={() => setShowSuggest(false)} />}
    </div>
  );
}

function statusLabel(status: Song['status']) {
  return status === 'must' ? 'Must play' : status === 'dnp' ? 'Do not play' : 'Request';
}
function statusClasses(status: Song['status']) {
  if (status === 'must') return 'bg-accent text-white';
  if (status === 'dnp') return 'bg-ink text-white';
  return 'bg-surface border border-line-strong text-ink-2';
}

function SuggestSongSheet({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    try {
      await api.post('/songs', { title, artist });
      await qc.invalidateQueries({ queryKey: ['songs'] });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-end z-40" onClick={onClose}>
      <div
        className="bg-bg w-full max-w-[480px] mx-auto rounded-t-2xl px-5 pt-5 pb-[calc(1.25rem+var(--safe-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-semibold mb-4">Suggest a song</h2>
        <label htmlFor="song-title" className="text-sm font-medium mb-2 block">Title</label>
        <input
          id="song-title"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-4"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label htmlFor="song-artist" className="text-sm font-medium mb-2 block">Artist</label>
        <input
          id="song-artist"
          className="w-full h-[52px] rounded-card border border-line-strong px-4 mb-6"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
        <PrimaryButton onClick={submit} disabled={!title.trim() || submitting}>
          {submitting ? 'Adding…' : 'Add suggestion'}
        </PrimaryButton>
      </div>
    </div>
  );
}
