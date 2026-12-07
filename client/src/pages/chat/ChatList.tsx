import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { Avatar, LoadingState, ErrorState, EmptyState } from '../../components/Common';
import { useMe } from '../../hooks/useMe';
import type { ChannelSummary } from '../../types';

export function ChatList() {
  const navigate = useNavigate();
  const { data: me } = useMe();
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
          <button className="text-accent font-semibold text-sm min-h-[44px] px-2">+ New channel</button>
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
    </div>
  );
}
