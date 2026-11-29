import { redirect } from "next/navigation";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { BackHeader } from "@/components/BackHeader";
import { EmptyState } from "@/components/EmptyState";
import { getCurrentMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export default async function PeoplePage() {
  const { member } = await getCurrentMember();
  if (!member) redirect("/login");

  const supabase = await createClient();
  const { data: members } = await supabase
    .from("members")
    .select("id, display_name, role_title, phone")
    .eq("wedding_id", member.wedding_id)
    .order("display_name");

  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="People" />

      {member.is_admin && (
        <Link
          href="/more/invite"
          className="flex items-center justify-center rounded-2xl border border-dashed py-3 font-medium"
          style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
        >
          + Invite someone
        </Link>
      )}

      {!members?.length ? (
        <EmptyState title="No members yet" body="Everyone in the wedding party will be listed here." />
      ) : (
        <div className="flex flex-col gap-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 rounded-2xl border p-4"
              style={{ borderColor: "var(--line)", background: "var(--surface)" }}
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-medium"
                style={{ background: "var(--accent-tint)", color: "var(--accent)" }}
              >
                {initials(m.display_name)}
              </span>
              <span className="flex-1">
                <span className="block font-medium">{m.display_name}</span>
                <span className="block text-sm" style={{ color: "var(--muted)" }}>
                  {m.role_title}
                </span>
              </span>
              <button
                aria-label={`Message ${m.display_name}`}
                className="flex h-11 w-11 items-center justify-center rounded-full"
                style={{ color: "var(--accent)" }}
              >
                <MessageCircle size={20} aria-hidden="true" />
              </button>
              <button
                aria-label={`Call ${m.display_name}`}
                disabled={!m.phone}
                className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30"
                style={{ color: "var(--accent)" }}
              >
                <Phone size={20} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
