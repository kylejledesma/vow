"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Message = {
  id: string;
  body: string;
  createdAt: string;
  memberId: string;
  senderName: string;
  pending?: boolean;
  failed?: boolean;
};

export function ChatThread({
  channelId,
  channelName,
  memberCount,
  currentMemberId,
  weddingId,
  initialMuted,
  initialMessages,
}: {
  channelId: string;
  channelName: string;
  memberCount: number;
  currentMemberId: string;
  weddingId: string;
  initialMuted: boolean;
  initialMessages: Message[];
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [muted, setMuted] = useState(initialMuted);
  const bottomRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  // Mark read on open, and again whenever a new message arrives while the
  // thread is already open.
  useEffect(() => {
    supabase.from("channel_members").update({ last_read_at: new Date().toISOString() }).eq("channel_id", channelId).eq("member_id", currentMemberId).then();
  }, [channelId, currentMemberId, messages.length, supabase]);

  useEffect(() => {
    const channel = supabase
      .channel(`messages:${channelId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `channel_id=eq.${channelId}` },
        async (payload) => {
          const row = payload.new as { id: string; body: string; created_at: string; member_id: string };
          // Our own optimistic sends are already in state; don't duplicate them.
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [...prev, { id: row.id, body: row.body, createdAt: row.created_at, memberId: row.member_id, senderName: "…" }];
          });

          if (row.member_id !== currentMemberId) {
            const { data } = await supabase.from("members").select("display_name").eq("id", row.member_id).maybeSingle();
            if (data) {
              setMessages((prev) => prev.map((m) => (m.id === row.id ? { ...m, senderName: data.display_name } : m)));
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelId, currentMemberId, supabase]);

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setDraft("");

    const tempId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, body, createdAt: new Date().toISOString(), memberId: currentMemberId, senderName: "You", pending: true },
    ]);

    const { data, error } = await supabase
      .from("messages")
      .insert({ wedding_id: weddingId, channel_id: channelId, member_id: currentMemberId, body })
      .select("id, created_at")
      .single();

    setMessages((prev) =>
      prev.map((m) =>
        m.id === tempId
          ? error
            ? { ...m, pending: false, failed: true }
            : { ...m, id: data!.id, createdAt: data!.created_at, pending: false }
          : m,
      ),
    );

    if (!error && data) {
      // Fire-and-forget: a push failure shouldn't affect the sender's own UI.
      fetch("/api/push/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: data.id }),
      }).catch((err) => console.error("Push notify failed", err));
    }
  }

  async function retry(message: Message) {
    setMessages((prev) => prev.filter((m) => m.id !== message.id));
    setDraft(message.body);
  }

  async function toggleMute() {
    const next = !muted;
    setMuted(next);
    await supabase.from("channel_members").update({ muted: next }).eq("channel_id", channelId).eq("member_id", currentMemberId);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-center gap-2">
        <Link href="/chat" aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full">
          <ChevronLeft size={22} aria-hidden="true" />
        </Link>
        <div className="flex-1">
          <h1 className="font-serif text-[24px] leading-tight">{channelName}</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {memberCount} {memberCount === 1 ? "person" : "people"}
          </p>
        </div>
        <button
          onClick={toggleMute}
          className="rounded-full border px-3 py-2 text-xs font-medium"
          style={{ borderColor: "var(--line-strong)", color: muted ? "var(--muted)" : "var(--accent)" }}
        >
          {muted ? "Muted" : "Mute"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 pb-4">
          {messages.map((m) => {
            const own = m.memberId === currentMemberId;
            return (
              <div key={m.id} className="flex flex-col" style={{ alignItems: own ? "flex-end" : "flex-start" }}>
                {!own && (
                  <span className="mb-1 text-xs font-medium" style={{ color: "var(--muted)" }}>
                    {m.senderName}
                  </span>
                )}
                <div
                  className="max-w-[80%] rounded-2xl px-4 py-2.5"
                  style={
                    own
                      ? { background: "var(--accent)", color: "white" }
                      : { background: "var(--surface)", border: "1px solid var(--line)" }
                  }
                >
                  {m.body}
                </div>
                {m.failed && (
                  <button onClick={() => retry(m)} className="mt-1 text-xs" style={{ color: "#7A2E3F" }}>
                    Failed to send · tap to retry
                  </button>
                )}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-center gap-2 border-t pt-3"
        style={{ borderColor: "var(--line)" }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${channelName}`}
          className="flex-1 rounded-full border px-4 py-3"
          style={{ borderColor: "var(--line-strong)", background: "var(--surface)" }}
        />
        <button
          type="submit"
          aria-label="Send"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
          style={{ background: "var(--accent)" }}
        >
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
