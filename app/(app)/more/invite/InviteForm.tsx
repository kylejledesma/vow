"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Team = { id: string; name: string };
type Channel = { id: string; name: string; kind: string };

const PRESETS = [
  { label: "Maid of Honor", roleTitle: "Maid of Honor", teamNames: ["Bridesmaids"], channelNames: ["Everyone", "Bridesmaids", "Shower planning"], isAdmin: false, isMusicMaster: false },
  { label: "Best man", roleTitle: "Best man", teamNames: ["Groomsmen"], channelNames: ["Everyone", "Groomsmen"], isAdmin: false, isMusicMaster: true },
  { label: "Bridesmaid", roleTitle: "Bridesmaid", teamNames: ["Bridesmaids"], channelNames: ["Everyone", "Bridesmaids"], isAdmin: false, isMusicMaster: false },
  { label: "Groomsman", roleTitle: "Groomsman", teamNames: ["Groomsmen"], channelNames: ["Everyone", "Groomsmen"], isAdmin: false, isMusicMaster: false },
  { label: "Family helper", roleTitle: "Family helper", teamNames: ["Catering & setup"], channelNames: ["Everyone", "Catering & setup"], isAdmin: false, isMusicMaster: false },
  { label: "Vendor", roleTitle: "Vendor", teamNames: [], channelNames: ["Everyone"], isAdmin: false, isMusicMaster: false },
  { label: "Planner", roleTitle: "Planner", teamNames: [], channelNames: ["Everyone"], isAdmin: true, isMusicMaster: false },
] as const;

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="rounded-full border px-4 py-2 text-sm font-medium"
      style={
        selected
          ? { background: "var(--accent)", color: "white", borderColor: "var(--accent)" }
          : { background: "var(--surface)", color: "var(--ink)", borderColor: "var(--line-strong)" }
      }
    >
      {children}
    </button>
  );
}

export function InviteForm({ teams, channels }: { teams: Team[]; channels: Channel[] }) {
  const [name, setName] = useState("");
  const [preset, setPreset] = useState<(typeof PRESETS)[number]["label"] | null>(null);
  const [roleTitle, setRoleTitle] = useState("");
  const [teamIds, setTeamIds] = useState<Set<string>>(new Set());
  const [channelIds, setChannelIds] = useState<Set<string>>(new Set());
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMusicMaster, setIsMusicMaster] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ link: string; roleTitle: string; channelCount: number } | null>(null);

  function applyPreset(label: (typeof PRESETS)[number]["label"]) {
    const p = PRESETS.find((x) => x.label === label)!;
    setPreset(label);
    setRoleTitle(p.roleTitle);
    setTeamIds(new Set(teams.filter((t) => (p.teamNames as readonly string[]).includes(t.name)).map((t) => t.id)));
    setChannelIds(new Set(channels.filter((c) => (p.channelNames as readonly string[]).includes(c.name)).map((c) => c.id)));
    setIsAdmin(p.isAdmin);
    setIsMusicMaster(p.isMusicMaster);
  }

  function toggle(set: Set<string>, setSet: (s: Set<string>) => void, id: string) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSet(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setError(null);

    const supabase = createClient();
    const { data, error } = await supabase
      .rpc("create_invite", {
        p_invitee_name: name,
        p_role_title: roleTitle,
        p_team_ids: Array.from(teamIds),
        p_channel_ids: Array.from(channelIds),
        p_is_admin: isAdmin,
        p_is_music_master: isMusicMaster,
      })
      .single();

    if (error || !data) {
      setStatus("error");
      setError(error?.message ?? "Something went wrong.");
      return;
    }

    setResult({
      link: `${window.location.origin}/join/${data.token}`,
      roleTitle,
      channelCount: channelIds.size,
    });
    setStatus("idle");
  }

  function reset() {
    setResult(null);
    setName("");
    setPreset(null);
    setRoleTitle("");
    setTeamIds(new Set());
    setChannelIds(new Set());
    setIsAdmin(false);
    setIsMusicMaster(false);
  }

  if (result) {
    return (
      <div className="flex flex-col gap-4">
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--line)", background: "var(--surface)" }}
        >
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Invite link
          </p>
          <p className="mt-1 break-all font-medium">{result.link}</p>
        </div>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          {result.roleTitle} · {result.channelCount} {result.channelCount === 1 ? "chat" : "chats"}
        </p>
        <button
          onClick={() => navigator.clipboard.writeText(result.link)}
          className="rounded-2xl py-3 font-medium text-white"
          style={{ background: "var(--accent)" }}
        >
          Copy link
        </button>
        <a
          href={result.link}
          target="_blank"
          rel="noreferrer"
          className="rounded-2xl border py-3 text-center font-medium"
          style={{ borderColor: "var(--line-strong)" }}
        >
          Preview what they will see
        </a>
        <button onClick={reset} className="rounded-2xl border py-3 font-medium" style={{ borderColor: "var(--line-strong)" }}>
          Create another invite
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Their name</span>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Maya Ortiz"
          className="rounded-xl border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Start from a role</span>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Chip key={p.label} selected={preset === p.label} onClick={() => applyPreset(p.label)}>
              {p.label}
            </Chip>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Role title</span>
        <input
          required
          value={roleTitle}
          onChange={(e) => setRoleTitle(e.target.value)}
          placeholder="Shown on the People list. Rename it for helpers, e.g. Emcee"
          className="rounded-xl border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Chats they join</span>
        <div className="flex flex-wrap gap-2">
          {channels.map((c) => (
            <Chip key={c.id} selected={channelIds.has(c.id)} onClick={() => toggle(channelIds, setChannelIds, c.id)}>
              {c.name}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Schedule they see</span>
        <div className="flex flex-wrap gap-2">
          {teams.map((t) => (
            <Chip key={t.id} selected={teamIds.has(t.id)} onClick={() => toggle(teamIds, setTeamIds, t.id)}>
              {t.name}
            </Chip>
          ))}
        </div>
      </div>

      <label
        className="flex items-center justify-between rounded-2xl border p-4"
        style={{ borderColor: "var(--line)", background: "var(--surface)" }}
      >
        <span>
          <span className="block font-medium">Music master</span>
          <span className="block text-sm" style={{ color: "var(--muted)" }}>
            Can mark songs must-play or do-not-play
          </span>
        </span>
        <input type="checkbox" checked={isMusicMaster} onChange={(e) => setIsMusicMaster(e.target.checked)} className="h-6 w-6" />
      </label>

      <label
        className="flex items-center justify-between rounded-2xl border p-4"
        style={{ borderColor: "var(--line)", background: "var(--surface)" }}
      >
        <span>
          <span className="block font-medium">Co-admin</span>
          <span className="block text-sm" style={{ color: "var(--muted)" }}>
            Full control: schedule, announcements, invites, everyone&apos;s access
          </span>
        </span>
        <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} className="h-6 w-6" />
      </label>

      {error && (
        <p className="text-sm" style={{ color: "#7A2E3F" }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "saving" || !name.trim() || !roleTitle.trim()}
        className="rounded-2xl py-3 font-medium text-white disabled:opacity-60"
        style={{ background: "var(--accent)" }}
      >
        {status === "saving" ? "Creating…" : "Create invite"}
      </button>
    </form>
  );
}
