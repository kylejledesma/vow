import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../api/client';
import { PrimaryButton, LoadingState, ErrorState, Switch } from '../../components/Common';
import type { InvitePreview } from '../../types';

export function JoinFlow({ loggedIn }: { loggedIn: boolean }) {
  const { token } = useParams<{ token: string }>();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [notifsOn, setNotifsOn] = useState(true);
  const [alreadyJoined, setAlreadyJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const preview = useQuery({
    queryKey: ['invite-preview', token],
    queryFn: () => api.get<InvitePreview>(`/invites/${token}/preview`),
    retry: false,
  });

  useEffect(() => {
    if (loggedIn) setAlreadyJoined(true);
  }, [loggedIn]);

  if (preview.isLoading) return <LoadingState />;
  if (preview.isError) {
    const message =
      preview.error instanceof ApiError ? preview.error.message : 'This invite link is not valid.';
    return <ErrorState message={message} />;
  }
  const info = preview.data!;

  if (alreadyJoined) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center px-8">
        <h1 className="font-display text-3xl mb-3">You're already in</h1>
        <p className="text-muted mb-8">This device is already signed in to {info.coupleNames}'s wedding.</p>
        <PrimaryButton onClick={() => (window.location.href = '/home')}>Go to Home</PrimaryButton>
      </div>
    );
  }

  async function finish() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post<{ alreadyJoined?: boolean }>(`/auth/join/${token}`, {
        displayName,
        phone: phone || undefined,
      });
      if (res.alreadyJoined) {
        setAlreadyJoined(true);
      } else {
        await qc.invalidateQueries({ queryKey: ['me'] });
        window.location.href = '/home';
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  const steps = [
    <WelcomeStep key="welcome" info={info} onNext={() => setStep(1)} />,
    <QuickSetupStep
      key="setup"
      displayName={displayName}
      setDisplayName={setDisplayName}
      phone={phone}
      setPhone={setPhone}
      onNext={() => setStep(2)}
    />,
    <WhatYouGetStep key="whatyouget" info={info} onNext={() => setStep(3)} />,
    <StayInLoopStep
      key="stayinloop"
      notifsOn={notifsOn}
      setNotifsOn={setNotifsOn}
      onFinish={finish}
      submitting={submitting}
      error={error}
    />,
  ];

  return <div className="flex flex-col min-h-screen px-6 py-10">{steps[step]}</div>;
}

function WelcomeStep({ info, onNext }: { info: InvitePreview; onNext: () => void }) {
  return (
    <div className="flex flex-col flex-1">
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">Welcome</p>
      <h1 className="font-display text-[42px] leading-tight mb-3">{info.coupleNames}</h1>
      <p className="text-ink-2 mb-1">
        {new Date(info.date + 'T00:00:00').toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })}
      </p>
      <p className="text-ink-2 mb-8">{info.venueName}</p>
      <p className="mb-10">
        You're invited as <span className="font-semibold">{info.roleTitle}</span>.
      </p>
      <div className="mt-auto">
        <PrimaryButton onClick={onNext}>Get started</PrimaryButton>
      </div>
    </div>
  );
}

function QuickSetupStep({
  displayName,
  setDisplayName,
  phone,
  setPhone,
  onNext,
}: {
  displayName: string;
  setDisplayName: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col flex-1">
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
        Quick setup
      </p>
      <h1 className="font-display text-3xl mb-8">What should we call you?</h1>
      <label className="text-sm font-medium mb-2" htmlFor="name">
        Your name
      </label>
      <input
        id="name"
        className="h-[52px] rounded-card border border-line-strong px-4 mb-6"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="e.g. Maya Ortiz"
      />
      <label className="text-sm font-medium mb-2" htmlFor="phone">
        Mobile number (optional)
      </label>
      <input
        id="phone"
        className="h-[52px] rounded-card border border-line-strong px-4"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="For account recovery"
        type="tel"
      />
      <div className="mt-auto pt-10">
        <PrimaryButton onClick={onNext} disabled={!displayName.trim()}>
          Continue
        </PrimaryButton>
      </div>
    </div>
  );
}

function WhatYouGetStep({ info, onNext }: { info: InvitePreview; onNext: () => void }) {
  return (
    <div className="flex flex-col flex-1">
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
        What you get
      </p>
      <h1 className="font-display text-3xl mb-8">Everything in one place</h1>
      <ul className="flex flex-col gap-4 mb-10">
        <li className="flex items-center gap-3">
          <Bullet /> {info.channelCount} chat{info.channelCount === 1 ? '' : 's'} you're part of
        </li>
        <li className="flex items-center gap-3">
          <Bullet /> {info.eventCount} schedule event{info.eventCount === 1 ? '' : 's'} that apply to
          you
        </li>
        <li className="flex items-center gap-3">
          <Bullet /> Tasks assigned to you, announcements, people and the venue
        </li>
      </ul>
      <div className="mt-auto">
        <PrimaryButton onClick={onNext}>Continue</PrimaryButton>
      </div>
    </div>
  );
}

function Bullet() {
  return <span className="w-2 h-2 rounded-full bg-accent shrink-0" aria-hidden="true" />;
}

function StayInLoopStep({
  notifsOn,
  setNotifsOn,
  onFinish,
  submitting,
  error,
}: {
  notifsOn: boolean;
  setNotifsOn: (v: boolean) => void;
  onFinish: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <div className="flex flex-col flex-1">
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
        Stay in the loop
      </p>
      <h1 className="font-display text-3xl mb-6">Get the updates that matter</h1>
      <div className="flex items-center justify-between bg-surface border border-line rounded-card p-4 mb-6">
        <div>
          <p className="font-medium">Notifications</p>
          <p className="text-sm text-muted">You can fine-tune these later in Settings.</p>
        </div>
        <Switch checked={notifsOn} onChange={setNotifsOn} label="Notifications" />
      </div>
      {isIos && (
        <div className="bg-surface border border-line rounded-card p-4 mb-6 text-sm text-ink-2">
          <p className="font-medium text-ink mb-1">Add to Home Screen</p>
          <p>
            On iPhone, push notifications only work once this app is added to your Home Screen.
            Tap the Share icon, then "Add to Home Screen".
          </p>
        </div>
      )}
      {error && <p className="text-sm text-red-700 mb-4">{error}</p>}
      <div className="mt-auto">
        <PrimaryButton onClick={onFinish} disabled={submitting}>
          {submitting ? 'Joining…' : 'Finish'}
        </PrimaryButton>
      </div>
    </div>
  );
}
