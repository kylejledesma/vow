import { createClient } from "@/lib/supabase/server";
import { JoinFlow } from "./JoinFlow";
import { EmptyState } from "@/components/EmptyState";

const REASON_COPY: Record<string, string> = {
  not_found: "This invite link doesn't match one we know about. Ask whoever sent it for a fresh link.",
  revoked: "This invite has been turned off. Ask whoever sent it for a new one.",
  expired: "This invite has expired. Ask whoever sent it for a new link.",
  already_used: "This invite has already been used to join. If that wasn't you, ask for a new invite.",
};

export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_invite_preview", { p_token: token }).single();

  if (error || !data || !data.valid) {
    const reason = data?.reason ?? "not_found";
    return (
      <div className="app-shell px-5 pt-16">
        <EmptyState
          title="This invite isn't valid"
          body={REASON_COPY[reason] ?? REASON_COPY.not_found}
        />
      </div>
    );
  }

  return (
    <JoinFlow
      token={token}
      preview={{
        weddingName: data.wedding_name!,
        coupleNames: data.couple_names!,
        weddingDate: data.wedding_date!,
        venueName: data.venue_name,
        themeAccent: data.theme_accent!,
        roleTitle: data.role_title!,
        channelNames: data.channel_names ?? [],
        eventCount: data.event_count ?? 0,
      }}
    />
  );
}
