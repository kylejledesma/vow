import { useNavigate } from 'react-router-dom';
import { useMe } from '../hooks/useMe';

const items = [
  { to: '/people', title: 'People', body: "Who's in charge of what", icon: '👥' },
  { to: '/venue', title: 'Venue', body: 'Floor plan and pins', icon: '🗺️' },
  { to: '/music', title: 'Music', body: 'Playlist, must-plays and do-not-plays', icon: '🎵' },
  { to: '/settings', title: 'Settings', body: 'Wedding colors and notifications', icon: '🎛️' },
];

export function More() {
  const navigate = useNavigate();
  const { data: me } = useMe();

  return (
    <div className="px-5 pt-6 pb-4">
      <h1 className="font-display text-[32px] mb-5">More</h1>
      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <button
            key={item.to}
            onClick={() => navigate(item.to)}
            className="w-full flex items-center gap-3 bg-surface border border-line rounded-card p-4 text-left"
          >
            <span
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-tint)' }}
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <div className="flex-1">
              <p className="font-semibold">{item.title}</p>
              <p className="text-sm text-muted">{item.body}</p>
            </div>
            <span className="text-muted" aria-hidden="true">
              &rsaquo;
            </span>
          </button>
        ))}
        {me?.member.isAdmin && (
          <button
            onClick={() => navigate('/invite')}
            className="w-full flex items-center gap-3 bg-surface border border-line rounded-card p-4 text-left"
          >
            <span
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--accent-tint)' }}
              aria-hidden="true"
            >
              🔗
            </span>
            <div className="flex-1">
              <p className="font-semibold">Invite someone</p>
              <p className="text-sm text-muted">Create a link that sets up their role</p>
            </div>
            <span className="text-muted" aria-hidden="true">
              &rsaquo;
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
