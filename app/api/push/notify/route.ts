import { NextResponse } from "next/server";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPush } from "@/lib/push";

export async function POST(request: Request) {
  const { member } = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { messageId } = (await request.json()) as { messageId: string };
  if (!messageId) {
    return NextResponse.json({ error: "missing_message_id" }, { status: 400 });
  }

  // RLS-scoped: this 404s unless the caller can actually see this message,
  // i.e. belongs to its channel — the same guarantee as reading it normally.
  const supabase = await createClient();
  const { data: message } = await supabase
    .from("messages")
    .select("id, body, channel_id, member_id, channels(name)")
    .eq("id", messageId)
    .maybeSingle();

  if (!message) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const channelName = Array.isArray(message.channels) ? message.channels[0]?.name : message.channels?.name;

  // push_subscriptions has no FK to channel_members (both reference members
  // independently), so it can only be embedded under members, not directly
  // under channel_members — PostgREST embeds along FK edges only.
  const admin = createAdminClient();
  const { data: recipients } = await admin
    .from("channel_members")
    .select("member_id, muted, members(notif_prefs, push_subscriptions(endpoint, keys))")
    .eq("channel_id", message.channel_id)
    .neq("member_id", message.member_id);

  const results = await Promise.all(
    (recipients ?? [])
      .filter((r) => {
        if (r.muted) return false;
        const prefs = Array.isArray(r.members) ? r.members[0]?.notif_prefs : r.members?.notif_prefs;
        const chatMessagesEnabled = (prefs as { chat_messages?: boolean } | null)?.chat_messages;
        return chatMessagesEnabled !== false;
      })
      .flatMap((r) => {
        const m = Array.isArray(r.members) ? r.members[0] : r.members;
        const subs = m?.push_subscriptions;
        return Array.isArray(subs) ? subs : subs ? [subs] : [];
      })
      .map((sub) =>
        sendPush(sub as { endpoint: string; keys: { p256dh: string; auth: string } }, {
          title: channelName ?? "New message",
          body: message.body,
          url: `/chat/${message.channel_id}`,
        }),
      ),
  );

  return NextResponse.json({ sent: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length });
}
