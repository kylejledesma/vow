import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '../api/client';
import { getSocket } from '../api/socket';
import type { Me } from '../types';

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<Me>('/me'),
    retry: false,
  });
}

/** Invalidates queries when the server pushes realtime change events. */
export function useRealtimeInvalidation() {
  const qc = useQueryClient();
  useEffect(() => {
    const socket = getSocket();
    const invalidate = (keys: string[]) => () => qc.invalidateQueries({ queryKey: keys });
    const handlers: [string, () => void][] = [
      ['announcement:changed', invalidate(['announcements'])],
      ['event:changed', invalidate(['events'])],
      ['task:changed', invalidate(['tasks'])],
      ['song:changed', invalidate(['songs'])],
      ['venue:changed', invalidate(['venue'])],
      ['message:new', invalidate(['channels'])],
      [
        'access:changed',
        () => qc.invalidateQueries(),
      ],
    ];
    for (const [evt, handler] of handlers) socket.on(evt, handler);
    return () => {
      for (const [evt, handler] of handlers) socket.off(evt, handler);
    };
  }, [qc]);
}
