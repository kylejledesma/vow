"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function WeddingForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    coupleNames: "",
    date: "",
    venueName: "",
    displayName: "",
  });
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.rpc("create_wedding_with_admin", {
      p_name: `${form.coupleNames}'s Wedding`,
      p_couple_names: form.coupleNames,
      p_date: form.date,
      p_venue_name: form.venueName,
      p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      p_display_name: form.displayName,
    });

    if (error) {
      setStatus("error");
      setError(error.message);
      return;
    }

    router.push("/home");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Couple&apos;s names</span>
        <input
          required
          value={form.coupleNames}
          onChange={(e) => update("coupleNames", e.target.value)}
          placeholder="e.g. Alex & Sam"
          className="rounded-xl border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Wedding date</span>
        <input
          type="date"
          required
          value={form.date}
          onChange={(e) => update("date", e.target.value)}
          className="rounded-xl border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Venue</span>
        <input
          value={form.venueName}
          onChange={(e) => update("venueName", e.target.value)}
          placeholder="e.g. The Orchard House"
          className="rounded-xl border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Your name</span>
        <input
          required
          value={form.displayName}
          onChange={(e) => update("displayName", e.target.value)}
          placeholder="How you'll show up to your wedding party"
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
        disabled={status === "saving"}
        className="mt-2 rounded-2xl py-3 font-medium text-white disabled:opacity-60"
        style={{ background: "var(--accent)" }}
      >
        {status === "saving" ? "Creating…" : "Create your wedding"}
      </button>
    </form>
  );
}
