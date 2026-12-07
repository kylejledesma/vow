import { NavLink } from 'react-router-dom';

const tabs = [
  { to: '/home', label: 'Home', icon: HomeIcon },
  { to: '/chat', label: 'Chat', icon: ChatIcon },
  { to: '/schedule', label: 'Schedule', icon: ScheduleIcon },
  { to: '/tasks', label: 'Tasks', icon: TasksIcon },
  { to: '/more', label: 'More', icon: MoreIcon },
];

export function TabBar({ unreadTotal = 0 }: { unreadTotal?: number }) {
  return (
    <nav
      className="sticky bottom-0 left-0 right-0 bg-surface border-t border-line flex pb-[var(--safe-bottom)] z-20"
      aria-label="Primary"
    >
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[44px] text-[11px] font-medium relative ${
              isActive ? 'text-accent' : 'text-muted'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className="relative">
                <t.icon active={isActive} />
                {t.to === '/chat' && unreadTotal > 0 && (
                  <span className="absolute -top-1 -right-1.5 bg-accent text-white text-[9px] rounded-full min-w-[14px] h-[14px] flex items-center justify-center px-0.5">
                    {unreadTotal > 9 ? '9+' : unreadTotal}
                  </span>
                )}
              </span>
              {t.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function iconProps(active?: boolean) {
  return {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: active ? 2.2 : 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
}

function HomeIcon({ active }: { active?: boolean }) {
  return (
    <svg {...iconProps(active)} aria-hidden="true">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
    </svg>
  );
}
function ChatIcon({ active }: { active?: boolean }) {
  return (
    <svg {...iconProps(active)} aria-hidden="true">
      <path d="M4 5h16v11H8l-4 4V5Z" />
    </svg>
  );
}
function ScheduleIcon({ active }: { active?: boolean }) {
  return (
    <svg {...iconProps(active)} aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </svg>
  );
}
function TasksIcon({ active }: { active?: boolean }) {
  return (
    <svg {...iconProps(active)} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </svg>
  );
}
function MoreIcon({ active }: { active?: boolean }) {
  return (
    <svg {...iconProps(active)} aria-hidden="true">
      <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
