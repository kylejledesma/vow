"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      setStatus("error");
      setError(error.message);
      return;
    }
    setStatus("sent");
  }

  return (
    <div className="app-shell px-5 pt-16">
      <p className="eyebrow">Couple &amp; planner sign-in</p>
      <h1 className="mt-1 font-serif text-[36px] leading-tight">Vow</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
        Enter your email and we&apos;ll send you a link to sign in — no password needed.
      </p>

      {status === "sent" ? (
        <div
          className="mt-8 rounded-2xl border p-4 text-sm"
          style={{ borderColor: "var(--line)", background: "var(--surface)" }}
        >
          Check <strong>{email}</strong> for a sign-in link.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="rounded-xl border px-4 py-3"
              style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
            />
          </label>
          {error && (
            <p className="text-sm" style={{ color: "#7A2E3F" }}>
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={status === "sending"}
            className="rounded-2xl py-3 font-medium text-white disabled:opacity-60"
            style={{ background: "var(--accent)" }}
          >
            {status === "sending" ? "Sending…" : "Send sign-in link"}
          </button>
        </form>
      )}
    </div>
  );
}
