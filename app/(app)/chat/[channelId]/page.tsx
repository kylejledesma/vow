import { notFound } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ChatThread } from "./ChatThread";

export default async function ChatThreadPage({ params }: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await params;
  const { member } = await getCurrentMember();
  if (!member) notFound();

  const supabase = await createClient();

  const { data: channel } = await supabase
    .from("channels")
    .select("id, name")
    .eq("id", channelId)
    .maybeSingle();

  if (!channel) notFound();

  const { count: memberCount } = await supabase
    .from("channel_members")
    .select("id", { count: "exact", head: true })
    .eq("channel_id", channelId);

  const { data: membership } = await supabase
    .from("channel_members")
    .select("muted")
    .eq("channel_id", channelId)
    .eq("member_id", member.id)
    .maybeSingle();

  if (!membership) notFound();

  const { data: messages } = await supabase
    .from("messages")
    .select("id, body, created_at, member_id, members(display_name)")
    .eq("channel_id", channelId)
    .order("created_at", { ascending: true })
    .limit(200);

  return (
    <ChatThread
      channelId={channelId}
      channelName={channel.name}
      memberCount={memberCount ?? 0}
      currentMemberId={member.id}
      weddingId={member.wedding_id}
      initialMuted={membership.muted}
      initialMessages={(messages ?? []).map((m) => ({
        id: m.id,
        body: m.body,
        createdAt: m.created_at,
        memberId: m.member_id,
        senderName: (Array.isArray(m.members) ? m.members[0]?.display_name : m.members?.display_name) ?? "Someone",
      }))}
    />
  );
}
