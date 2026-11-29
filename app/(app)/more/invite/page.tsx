import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/components/BackHeader";
import { InviteForm } from "./InviteForm";

export default async function InviteSomeonePage() {
  const { member } = await getCurrentMember();
  if (!member) redirect("/login");
  if (!member.is_admin) redirect("/more");

  const supabase = await createClient();
  const [{ data: teams }, { data: channels }] = await Promise.all([
    supabase.from("teams").select("id, name").eq("wedding_id", member.wedding_id).order("name"),
    supabase.from("channels").select("id, name, kind").eq("wedding_id", member.wedding_id).order("name"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="Invite someone" />
      <InviteForm teams={teams ?? []} channels={channels ?? []} />
    </div>
  );
}
