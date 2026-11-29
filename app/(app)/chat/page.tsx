import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/EmptyState";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function initial(name: string) {
  return name[0]?.toUpperCase() ?? "?";
}

export default async function ChatListPage() {
  const { member } = await getCurrentMember();
  if (!member) redirect("/login");

  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("channel_members")
    .select("channel_id, last_read_at, channels(id, name)")
    .eq("member_id", member.id);

  const channelIds = (memberships ?? []).map((m) => m.channel_id);

  const [{ data: counts }, { data: lastMessages }] = await Promise.all([
    channelIds.length
      ? supabase.from("channel_members").select("channel_id").in("channel_id", channelIds)
      : Promise.resolve({ data: [] as { channel_id: string }[] }),
    channelIds.length
      ? supabase
          .from("messages")
          .select("channel_id, body, created_at")
          .in("channel_id", channelIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { channel_id: string; body: string; created_at: string }[] }),
  ]);

  const memberCountByChannel = new Map<string, number>();
  for (const row of counts ?? []) {
    memberCountByChannel.set(row.channel_id, (memberCountByChannel.get(row.channel_id) ?? 0) + 1);
  }

  const lastMessageByChannel = new Map<string, { body: string; created_at: string }>();
  for (const row of lastMessages ?? []) {
    if (!lastMessageByChannel.has(row.channel_id)) {
      lastMessageByChannel.set(row.channel_id, row);
    }
  }

  const channels = (memberships ?? [])
    .map((m) => {
      const channel = Array.isArray(m.channels) ? m.channels[0] : m.channels;
      if (!channel) return null;
      const last = lastMessageByChannel.get(m.channel_id);
      const unread = last ? !m.last_read_at || new Date(last.created_at) > new Date(m.last_read_at) : false;
      return {
        id: channel.id,
        name: channel.name,
        memberCount: memberCountByChannel.get(m.channel_id) ?? 0,
        preview: last?.body ?? "No messages yet.",
        unread,
      };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-[36px] leading-tight">Chats</h1>
      </div>
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        You only see channels you&apos;ve been added to.
      </p>

      {channels.length === 0 ? (
        <EmptyState
          title="No channels yet"
          body="You'll see the channels you've been added to here once you join a wedding."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {channels.map((c) => (
            <Link
              key={c.id}
              href={`/chat/${c.id}`}
              className="flex items-center gap-3 rounded-2xl border p-4"
              style={{ borderColor: "var(--line)", background: "var(--surface)" }}
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-medium"
                style={{ background: "var(--accent-tint)", color: "var(--accent)" }}
              >
                {initial(c.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{c.name}</span>
                <span className="block truncate text-sm" style={{ color: "var(--muted)" }}>
                  {c.preview}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  {c.memberCount} {c.memberCount === 1 ? "person" : "people"}
                </span>
                {c.unread && (
                  <span aria-label="Unread" className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--accent)" }} />
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
