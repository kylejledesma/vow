import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-surface border border-line rounded-card p-4 ${className}`}>{children}</div>
  );
}

export function Chip({
  selected,
  onClick,
  children,
  disabled,
}: {
  selected: boolean;
  onClick?: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`rounded-pill px-4 min-h-[44px] text-sm font-medium border transition-colors ${
        selected
          ? 'bg-accent border-accent text-white'
          : 'bg-surface border-line-strong text-ink-2'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`w-full h-[52px] rounded-card bg-accent text-white font-semibold disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function BackHeader({ title, right }: { title: string; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="flex items-center justify-between px-5 pt-5 pb-3">
      <button
        onClick={() => navigate(-1)}
        aria-label="Back"
        className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-2xl text-ink"
      >
        &lsaquo;
      </button>
      <h1 className="font-display text-[28px] leading-none">{title}</h1>
      <div className="min-w-[44px] flex justify-end">{right}</div>
    </header>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center text-center py-16 px-6 text-muted">
      <p className="font-medium text-ink mb-1">{title}</p>
      <p className="text-sm">{body}</p>
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16 text-muted text-sm" role="status">
      Loading…
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center text-center py-16 px-6 text-muted" role="alert">
      <p className="font-medium text-ink mb-1">Something went wrong</p>
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function Avatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div
      className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
      style={{ background: 'var(--accent-tint)', color: 'var(--accent)' }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 -translate-x-1/2 bottom-[76px] bg-ink text-white text-sm px-4 py-3 rounded-card shadow-lg z-30 max-w-[90%] text-center"
    >
      {message}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-[46px] h-[28px] rounded-full relative transition-colors shrink-0 ${
        checked ? 'bg-accent' : 'bg-line-strong'
      }`}
    >
      <span
        className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[18px]' : ''
        }`}
      />
    </button>
  );
}
