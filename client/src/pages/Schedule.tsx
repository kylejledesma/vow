import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { Card, LoadingState, ErrorState, EmptyState } from '../components/Common';
import type { EventItem, Team } from '../types';

export function Schedule() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [scope, setScope] = useState<'mine' | 'all'>('mine');

  const teams = useQuery({ queryKey: ['teams'], queryFn: () => api.get<Team[]>('/teams') });
  const events = useQuery({
    queryKey: ['events', scope],
    queryFn: () => api.get<{ events: EventItem[] }>(`/events?scope=${scope}`),
  });

  const teamName = (id: string) => teams.data?.find((t) => t.id === id)?.name ?? '';

  const grouped = new Map<string, EventItem[]>();
  for (const e of events.data?.events ?? []) {
    if (!grouped.has(e.day)) grouped.set(e.day, []);
    grouped.get(e.day)!.push(e);
  }

  return (
    <div className="px-5 pt-6 pb-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display text-[32px]">Schedule</h1>
        {me?.member.isAdmin && (
          <button
            onClick={() => navigate('/schedule/add')}
            className="text-accent font-semibold text-sm min-h-[44px] px-2"
          >
            + Add event
          </button>
        )}
      </div>

      {me?.member.isAdmin && (
        <div className="flex bg-segment rounded-pill p-1 mb-6">
          <button
            onClick={() => setScope('mine')}
            className={`flex-1 h-10 rounded-pill text-sm font-medium ${
              scope === 'mine' ? 'bg-surface shadow-sm' : 'text-muted'
            }`}
          >
            My schedule
          </button>
          <button
            onClick={() => setScope('all')}
            className={`flex-1 h-10 rounded-pill text-sm font-medium ${
              scope === 'all' ? 'bg-surface shadow-sm' : 'text-muted'
            }`}
          >
            Full master
          </button>
        </div>
      )}

      {events.isLoading && <LoadingState />}
      {events.isError && <ErrorState message="Couldn't load the schedule." />}
      {events.data && grouped.size === 0 && (
        <EmptyState title="Nothing scheduled yet" body="Events that apply to you will show up here." />
      )}

      {[...grouped.entries()].map(([day, items]) => (
        <div key={day} className="mb-6">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
            {new Date(day + 'T00:00:00').toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <div className="flex flex-col gap-3">
            {items.map((e) => (
              <div key={e.id} className="flex gap-3">
                <div className="w-[64px] shrink-0 pt-4 text-sm font-medium text-ink-2">
                  {e.startTime}
                </div>
                <Card
                  className="flex-1 cursor-pointer"
                >
                  <div
                    role={me?.member.isAdmin ? 'button' : undefined}
                    onClick={() => me?.member.isAdmin && navigate(`/schedule/${e.id}/edit`)}
                  >
                    <p className="font-semibold mb-1">{e.title}</p>
                    <p className="text-sm text-muted mb-1">
                      {[e.place, e.leadName].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-xs text-muted">
                      For: {e.visibleToAll ? 'Everyone' : e.teamIds.map(teamName).join(', ') || '—'}
                    </p>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
