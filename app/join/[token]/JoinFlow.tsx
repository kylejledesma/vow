"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { subscribeToPush } from "@/lib/push-client";

type Preview = {
  weddingName: string;
  coupleNames: string;
  weddingDate: string;
  venueName: string | null;
  themeAccent: string;
  roleTitle: string;
  channelNames: string[];
  eventCount: number;
};

const STEPS = ["welcome", "setup", "what-you-get", "stay-in-the-loop"] as const;
type Step = (typeof STEPS)[number];

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function JoinFlow({ token, preview }: { token: string; preview: Preview }) {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [notifsOn, setNotifsOn] = useState(true);
  const [status, setStatus] = useState<"idle" | "joining" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const step: Step = STEPS[stepIndex];

  function next() {
    setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
  }
  function back() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  async function handleJoin() {
    setStatus("joining");
    setError(null);

    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      const { error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) {
        setStatus("error");
        setError(signInError.message);
        return;
      }
    }

    const { error: redeemError } = await supabase.rpc("redeem_invite", {
      p_token: token,
      p_display_name: displayName,
      p_phone: phone || undefined,
    });

    if (redeemError) {
      setStatus("error");
      setError(redeemError.message);
      return;
    }

    if (notifsOn) {
      // Best-effort: push is one of several notification channels, never a
      // blocker to finishing the join.
      subscribeToPush().catch((err) => console.error("Push subscription failed", err));
    }

    router.push("/home");
    router.refresh();
  }

  return (
    <div className="app-shell px-5 pt-10 pb-10">
      <div className="mb-6 flex gap-1.5">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className="h-1 flex-1 rounded-full"
            style={{ background: i <= stepIndex ? "var(--accent)" : "var(--line)" }}
          />
        ))}
      </div>

      {step === "welcome" && (
        <div className="flex flex-col gap-4">
          <p className="eyebrow">You&apos;re invited</p>
          <h1 className="font-serif text-[36px] leading-tight">{preview.coupleNames}</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {formatDate(preview.weddingDate)}
            {preview.venueName ? ` · ${preview.venueName}` : ""}
          </p>
          <div
            className="mt-2 rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Your role
            </p>
            <p className="font-medium">{preview.roleTitle}</p>
          </div>
          <button
            onClick={next}
            className="mt-4 rounded-2xl py-3 font-medium text-white"
            style={{ background: "var(--accent)" }}
          >
            Let&apos;s go
          </button>
        </div>
      )}

      {step === "setup" && (
        <div className="flex flex-col gap-4">
          <h1 className="font-serif text-[32px] leading-tight">Quick setup</h1>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Your name</span>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Maya Ortiz"
              className="rounded-xl border px-4 py-3"
              style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Mobile number (optional)</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 555-5555"
              className="rounded-xl border px-4 py-3"
              style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
            />
          </label>
          <div className="mt-2 flex gap-3">
            <button onClick={back} className="flex-1 rounded-2xl border py-3 font-medium" style={{ borderColor: "var(--line-strong)" }}>
              Back
            </button>
            <button
              onClick={next}
              disabled={!displayName.trim()}
              className="flex-1 rounded-2xl py-3 font-medium text-white disabled:opacity-60"
              style={{ background: "var(--accent)" }}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === "what-you-get" && (
        <div className="flex flex-col gap-4">
          <h1 className="font-serif text-[32px] leading-tight">What you get</h1>
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Chats
            </p>
            <p className="font-medium">{preview.channelNames.join(", ") || "None yet"}</p>
          </div>
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Schedule
            </p>
            <p className="font-medium">
              {preview.eventCount} {preview.eventCount === 1 ? "event" : "events"} for you
            </p>
          </div>
          <div className="mt-2 flex gap-3">
            <button onClick={back} className="flex-1 rounded-2xl border py-3 font-medium" style={{ borderColor: "var(--line-strong)" }}>
              Back
            </button>
            <button
              onClick={next}
              className="flex-1 rounded-2xl py-3 font-medium text-white"
              style={{ background: "var(--accent)" }}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {step === "stay-in-the-loop" && (
        <div className="flex flex-col gap-4">
          <h1 className="font-serif text-[32px] leading-tight">Stay in the loop</h1>
          <label
            className="flex items-center justify-between rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <span>
              <span className="block font-medium">Notifications</span>
              <span className="block text-sm" style={{ color: "var(--muted)" }}>
                New messages, announcements and schedule changes
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifsOn}
              onChange={(e) => setNotifsOn(e.target.checked)}
              className="h-6 w-6"
            />
          </label>
          <div
            className="rounded-2xl border p-4 text-sm"
            style={{ borderColor: "var(--line)", background: "var(--surface)", color: "var(--muted)" }}
          >
            On an iPhone, push notifications only work once Vow is added to your Home
            Screen: tap the Share icon, then &quot;Add to Home Screen&quot;.
          </div>
          {error && (
            <p className="text-sm" style={{ color: "#7A2E3F" }}>
              {error}
            </p>
          )}
          <div className="mt-2 flex gap-3">
            <button onClick={back} className="flex-1 rounded-2xl border py-3 font-medium" style={{ borderColor: "var(--line-strong)" }}>
              Back
            </button>
            <button
              onClick={handleJoin}
              disabled={status === "joining"}
              className="flex-1 rounded-2xl py-3 font-medium text-white disabled:opacity-60"
              style={{ background: "var(--accent)" }}
            >
              {status === "joining" ? "Joining…" : "Join"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
