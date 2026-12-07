import { useQuery } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { Card, LoadingState, ErrorState, EmptyState, Toast } from '../components/Common';
import type { Announcement, EventItem } from '../types';

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  const ms = target.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round(ms / 86_400_000);
}

export function Home() {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const location = useLocation();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      setToast(state.toast);
      window.history.replaceState({}, '');
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [location.state]);

  const announcements = useQuery({
    queryKey: ['announcements'],
    queryFn: () => api.get<Announcement[]>('/announcements'),
  });
  const events = useQuery({
    queryKey: ['events', 'mine'],
    queryFn: () => api.get<{ events: EventItem[]; upNextId: string | null }>('/events?scope=mine'),
  });

  if (!me) return <LoadingState />;

  const days = daysUntil(me.wedding.date);
  const upNext = events.data?.events.find((e) => e.id === events.data?.upNextId);
  const pinned = (announcements.data ?? []).filter((a) => a.pinned);

  return (
    <div className="px-5 pt-6 pb-4">
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-1">
        Hi {me.member.displayName.split(' ')[0]}
      </p>
      <h1 className="font-display text-[42px] leading-tight mb-2">{me.wedding.coupleNames}</h1>
      <div className="flex items-center gap-2 text-sm text-ink-2 mb-6 flex-wrap">
        <span>
          {new Date(me.wedding.date + 'T00:00:00').toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
        <span>·</span>
        <span>{me.wedding.venueName}</span>
        <span className="bg-segment rounded-pill px-2.5 py-1 text-xs font-medium">
          {days >= 0 ? `${days} days` : "It's here"}
        </span>
      </div>

      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted">Pinned</p>
        {me.member.isAdmin && (
          <button
            onClick={() => navigate('/post')}
            className="text-accent font-semibold text-sm min-h-[44px] px-2"
          >
            + Post
          </button>
        )}
      </div>

      {announcements.isLoading && <LoadingState />}
      {announcements.isError && <ErrorState message="Couldn't load announcements." />}
      {announcements.data && pinned.length === 0 && (
        <EmptyState title="Nothing pinned yet" body="Announcements the couple pins will show up here." />
      )}
      <div className="flex flex-col gap-3 mb-8">
        {pinned.map((a) => (
          <Card key={a.id}>
            <p className="font-semibold mb-1">{a.title}</p>
            <p className="text-sm text-ink-2 mb-2">{a.body}</p>
            <p className="text-xs text-muted">
              {a.authorName} · Pinned {new Date(a.createdAt).toLocaleDateString()} ·{' '}
              {a.audienceLabel ?? 'Selected teams'}
            </p>
          </Card>
        ))}
      </div>

      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
        Up next for you
      </p>
      {events.isLoading && <LoadingState />}
      {upNext ? (
        <button
          onClick={() => navigate('/schedule')}
          className="w-full text-left rounded-card p-5 text-white"
          style={{ background: 'var(--accent)' }}
        >
          <p className="text-sm opacity-90 mb-1">
            {new Date(upNext.day + 'T00:00:00').toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}{' '}
            · {upNext.startTime}
          </p>
          <p className="font-display text-2xl mb-1">{upNext.title}</p>
          <p className="text-sm opacity-90">
            {upNext.place}
            {upNext.leadName ? ` · ${upNext.leadName}` : ''}
          </p>
        </button>
      ) : (
        !events.isLoading && <EmptyState title="Nothing scheduled yet" body="Check back soon." />
      )}

      <Toast message={toast} />
    </div>
  );
}
