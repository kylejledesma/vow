import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { PALETTE_PRESETS, contrastWithWhite } from '@party/shared';
import { api } from '../api/client';
import { useMe } from '../hooks/useMe';
import { BackHeader, Switch, PrimaryButton } from '../components/Common';

export function Settings() {
  const qc = useQueryClient();
  const { data: me } = useMe();

  async function updatePrefs(patch: Partial<NonNullable<typeof me>['member']['notifPrefs']>) {
    if (!me) return;
    await api.patch('/me', { notifPrefs: { ...me.member.notifPrefs, ...patch } });
    qc.invalidateQueries({ queryKey: ['me'] });
  }

  if (!me) return null;

  return (
    <div className="pb-10">
      <BackHeader title="Settings" />
      <div className="px-5">
        <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-3">
          Notifications
        </p>
        <div className="bg-surface border border-line rounded-card divide-y divide-line mb-8">
          <PrefRow
            label="Chat messages"
            checked={me.member.notifPrefs.chatMessages}
            onChange={(v) => updatePrefs({ chatMessages: v })}
          />
          <PrefRow
            label="Announcements"
            checked={me.member.notifPrefs.announcements}
            onChange={(v) => updatePrefs({ announcements: v })}
          />
          <PrefRow
            label="Schedule changes"
            checked={me.member.notifPrefs.scheduleChanges}
            onChange={(v) => updatePrefs({ scheduleChanges: v })}
          />
          <PrefRow
            label="Task assignments"
            checked={me.member.notifPrefs.taskAssignments}
            onChange={(v) => updatePrefs({ taskAssignments: v })}
          />
        </div>

        {me.member.isAdmin && <ThemeEditor currentPaletteKey={me.wedding.theme.paletteKey} />}
      </div>
    </div>
  );
}

function PrefRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-4">
      <p className="font-medium">{label}</p>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function ThemeEditor({ currentPaletteKey }: { currentPaletteKey: string }) {
  const qc = useQueryClient();
  const [paletteKey, setPaletteKey] = useState(currentPaletteKey);
  const [customAccent, setCustomAccent] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedPreset = PALETTE_PRESETS.find((p) => p.key === paletteKey);
  const accent = paletteKey === 'custom' && /^#[0-9a-fA-F]{6}$/.test(customAccent) ? customAccent : selectedPreset?.accent ?? PALETTE_PRESETS[0].accent;
  const bg = paletteKey === 'custom' ? '#FAF8F5' : selectedPreset?.bg ?? PALETTE_PRESETS[0].bg;
  const ratio = /^#[0-9a-fA-F]{6}$/.test(accent) ? contrastWithWhite(accent) : 0;
  const meetsMinimum = ratio >= 4.5;

  async function save() {
    setSaving(true);
    try {
      await api.put('/wedding/theme', { accent, bg, paletteKey });
      await qc.invalidateQueries({ queryKey: ['me'] });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-1">
        Wedding colors
      </p>
      <p className="text-sm text-muted mb-4">
        Pick a palette or set your own accent. Everyone's app updates to match.
      </p>
      <div className="grid grid-cols-2 gap-3 mb-5">
        {PALETTE_PRESETS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPaletteKey(p.key)}
            className={`flex items-center gap-2 bg-surface border rounded-card p-3 text-left ${
              paletteKey === p.key ? 'border-accent border-2' : 'border-line'
            }`}
          >
            <span className="flex -space-x-2">
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ background: p.accent }} />
              <span className="w-6 h-6 rounded-full border-2 border-white" style={{ background: p.bg }} />
            </span>
            <span className="text-sm font-medium">{p.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-card p-4 mb-5">
        <p className="font-medium mb-3">Custom accent</p>
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-card border border-line-strong shrink-0"
            style={{ background: /^#[0-9a-fA-F]{6}$/.test(customAccent) ? customAccent : '#ffffff' }}
          />
          <input
            className="flex-1 h-[48px] rounded-card border border-line-strong px-3"
            value={customAccent}
            onChange={(e) => {
              setCustomAccent(e.target.value);
              setPaletteKey('custom');
            }}
            placeholder="#5E4B8B"
          />
        </div>
        {paletteKey === 'custom' && /^#[0-9a-fA-F]{6}$/.test(customAccent) && (
          <p className={`text-sm mt-3 ${meetsMinimum ? 'text-ink-2' : 'text-red-700'}`}>
            Contrast with white text: {ratio.toFixed(1)}:1.{' '}
            {meetsMinimum ? 'Meets the 4.5:1 minimum.' : "Below 4.5:1 — we'll darken it to stay readable."}
          </p>
        )}
      </div>

      <div className="rounded-card p-5 mb-6" style={{ background: bg, border: '1px solid var(--line)' }}>
        <p className="text-xs font-semibold tracking-[0.12em] uppercase text-muted mb-2">Preview</p>
        <p className="font-display text-2xl mb-3" style={{ color: '#1C1B1A' }}>
          Alex & Sam
        </p>
        <button
          className="w-full h-[48px] rounded-card text-white font-semibold"
          style={{ background: accent }}
        >
          Post announcement
        </button>
      </div>

      <PrimaryButton onClick={save} disabled={saving}>
        {saving ? 'Saving…' : 'Save colors'}
      </PrimaryButton>
    </>
  );
}
