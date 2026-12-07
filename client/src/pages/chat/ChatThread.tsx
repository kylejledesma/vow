import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { getSocket } from '../../api/socket';
import { useMe } from '../../hooks/useMe';
import { BackHeader, LoadingState, ErrorState } from '../../components/Common';
import type { ChannelSummary, ChatMessage } from '../../types';

interface PendingMessage extends ChatMessage {
  status: 'sending' | 'failed';
}

export function ChatThread() {
  const { channelId } = useParams<{ channelId: string }>();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const channels = useQuery({
    queryKey: ['channels'],
    queryFn: () => api.get<ChannelSummary[]>('/channels'),
  });
  const channel = channels.data?.find((c) => c.id === channelId);

  const messagesQuery = useQuery({
    queryKey: ['messages', channelId],
    queryFn: () => api.get<{ messages: ChatMessage[]; nextCursor: string | null }>(
      `/channels/${channelId}/messages`,
    ),
    enabled: !!channelId,
  });

  const markRead = useCallback(() => {
    if (!channelId) return;
    api.post(`/channels/${channelId}/read`, { upTo: new Date().toISOString() }).then(() => {
      qc.invalidateQueries({ queryKey: ['me'] });
      qc.invalidateQueries({ queryKey: ['channels'] });
    });
  }, [channelId, qc]);

  useEffect(() => {
    markRead();
  }, [markRead]);

  useEffect(() => {
    const socket = getSocket();
    function onNew(msg: ChatMessage) {
      if (msg.channelId !== channelId) return;
      qc.setQueryData<{ messages: ChatMessage[]; nextCursor: string | null } | undefined>(
        ['messages', channelId],
        (old) => {
          if (!old) return old;
          if (old.messages.some((m) => m.clientId === msg.clientId)) return old;
          return { ...old, messages: [msg, ...old.messages] };
        },
      );
      setPending((prev) => prev.filter((p) => p.clientId !== msg.clientId));
      markRead();
    }
    socket.on('message:new', onNew);
    return () => {
      socket.off('message:new', onNew);
    };
  }, [channelId, qc, markRead]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messagesQuery.data, pending]);

  if (!me) return <LoadingState />;

  async function send() {
    const body = draft.trim();
    if (!body || !channelId) return;
    const clientId = `${me!.member.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const optimistic: PendingMessage = {
      id: clientId,
      channelId,
      memberId: me!.member.id,
      memberName: me!.member.displayName,
      body,
      clientId,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };
    setPending((prev) => [...prev, optimistic]);
    setDraft('');
    try {
      await api.post(`/channels/${channelId}/messages`, { body, clientId });
    } catch {
      setPending((prev) => prev.map((p) => (p.clientId === clientId ? { ...p, status: 'failed' } : p)));
    }
  }

  function retry(msg: PendingMessage) {
    setPending((prev) => prev.map((p) => (p.clientId === msg.clientId ? { ...p, status: 'sending' } : p)));
    api
      .post(`/channels/${msg.channelId}/messages`, { body: msg.body, clientId: msg.clientId })
      .catch(() => setPending((prev) => prev.map((p) => (p.clientId === msg.clientId ? { ...p, status: 'failed' } : p))));
  }

  const history = [...(messagesQuery.data?.messages ?? [])].reverse();

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <BackHeader title={channel?.name ?? ''} />
      {channel && <p className="px-5 -mt-2 mb-2 text-sm text-muted">{channel.memberCount} people</p>}

      {messagesQuery.isLoading && <LoadingState />}
      {messagesQuery.isError && <ErrorState message="Couldn't load messages." />}

      <div ref={listRef} className="flex-1 overflow-y-auto px-5 flex flex-col gap-3 pb-3">
        {history.map((m) => (
          <MessageBubble key={m.id} message={m} isOwn={m.memberId === me.member.id} />
        ))}
        {pending.map((m) => (
          <MessageBubble
            key={m.clientId}
            message={m}
            isOwn
            status={m.status}
            onRetry={() => retry(m)}
          />
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-center gap-2 px-4 pt-4 pb-[calc(1rem+var(--safe-bottom))] border-t border-line bg-surface"
      >
        <input
          className="flex-1 h-[48px] rounded-pill border border-line-strong px-4"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${channel?.name ?? ''}`}
          maxLength={4000}
          aria-label="Message"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.trim()}
          className="w-[48px] h-[48px] rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-40"
        >
          →
        </button>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  isOwn,
  status,
  onRetry,
}: {
  message: ChatMessage;
  isOwn: boolean;
  status?: 'sending' | 'failed';
  onRetry?: () => void;
}) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = message.body.split(urlRegex);
  return (
    <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
      {!isOwn && <p className="text-xs text-muted mb-1 px-1">{message.memberName}</p>}
      {isOwn && status !== 'sending' && status !== 'failed' && (
        <p className="text-xs text-muted mb-1 px-1">You</p>
      )}
      <div
        className={`max-w-[80%] rounded-card px-4 py-3 text-sm ${
          isOwn ? 'text-white rounded-br-sm' : 'bg-surface border border-line rounded-bl-sm'
        }`}
        style={isOwn ? { background: 'var(--accent)' } : undefined}
      >
        {parts.map((part, i) =>
          i % 2 === 1 ? (
            <a
              key={i}
              href={part}
              target="_blank"
              rel="noreferrer"
              className={isOwn ? 'underline' : 'underline text-accent'}
            >
              {part}
            </a>
          ) : (
            <span key={i}>{part}</span>
          ),
        )}
      </div>
      {status === 'failed' && (
        <button onClick={onRetry} className="text-xs text-red-700 mt-1 px-1">
          Failed to send · Retry
        </button>
      )}
    </div>
  );
}
