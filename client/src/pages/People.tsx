import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { Avatar, BackHeader, LoadingState, ErrorState } from '../components/Common';
import type { Person } from '../types';

export function People() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const people = useQuery({ queryKey: ['people'], queryFn: () => api.get<Person[]>('/people') });

  return (
    <div className="pb-4">
      <BackHeader title="People" />
      <div className="px-5">
        {me?.member.isAdmin && (
          <button
            onClick={() => navigate('/invite')}
            className="w-full h-[52px] rounded-card border-2 border-dashed border-line-strong text-accent font-semibold mb-5"
          >
            + Invite someone
          </button>
        )}

        {people.isLoading && <LoadingState />}
        {people.isError && <ErrorState message="Couldn't load people." />}

        <div className="flex flex-col gap-3">
          {people.data?.map((p) => (
            <div key={p.id} className="flex items-center gap-3 bg-surface border border-line rounded-card p-4">
              <Avatar name={p.displayName} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{p.displayName}</p>
                <p className="text-sm text-muted truncate">
                  {p.roleTitle}
                  {p.isMusicMaster ? ' · Music master' : ''}
                </p>
                {p.inChargeOf && <p className="text-sm text-muted truncate">In charge of: {p.inChargeOf}</p>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={p.phone ? `sms:${p.phone}` : undefined}
                  aria-label={`Message ${p.displayName}`}
                  className={`w-11 h-11 flex items-center justify-center text-accent ${!p.phone ? 'opacity-30 pointer-events-none' : ''}`}
                >
                  💬
                </a>
                <a
                  href={p.phone ? `tel:${p.phone}` : undefined}
                  aria-label={`Call ${p.displayName}`}
                  className={`w-11 h-11 flex items-center justify-center text-accent ${!p.phone ? 'opacity-30 pointer-events-none' : ''}`}
                >
                  📞
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
