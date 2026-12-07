import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { APP_NAME } from '@party/shared';
import { api } from '../api/client';
import { PrimaryButton } from '../components/Common';

export function Landing() {
  const qc = useQueryClient();
  const [step, setStep] = useState<'identify' | 'code'>('identify');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/auth/recover/start', { identifier });
      setSent(true);
      setStep('code');
    } catch {
      setError('Something went wrong. Try again.');
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/auth/recover/verify', { identifier, code });
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch {
      setError('That code is invalid or expired.');
    }
  }

  return (
    <div className="flex flex-col min-h-screen px-6 py-16">
      <h1 className="font-display text-[42px] leading-tight mb-2">{APP_NAME}</h1>
      <p className="text-muted mb-10">
        The hub for a wedding party. You need an invite link to join, or sign back in below if
        you've already joined.
      </p>
      {step === 'identify' ? (
        <form onSubmit={sendCode} className="flex flex-col gap-4">
          <label className="text-sm font-medium" htmlFor="identifier">
            Email or mobile number
          </label>
          <input
            id="identifier"
            className="h-[52px] rounded-card border border-line-strong px-4"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@example.com"
            required
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <PrimaryButton type="submit">Send recovery code</PrimaryButton>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4">
          {sent && (
            <p className="text-sm text-muted">
              If that matches an account, a 6-digit code was sent. Check your email or messages
              (in dev, check the server log).
            </p>
          )}
          <label className="text-sm font-medium" htmlFor="code">
            6-digit code
          </label>
          <input
            id="code"
            className="h-[52px] rounded-card border border-line-strong px-4 tracking-widest text-center text-lg"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            maxLength={6}
            required
          />
          {error && <p className="text-sm text-red-700">{error}</p>}
          <PrimaryButton type="submit">Sign in</PrimaryButton>
        </form>
      )}
    </div>
  );
}
