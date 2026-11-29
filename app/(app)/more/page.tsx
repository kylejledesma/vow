import Link from "next/link";
import { Users, Map, Music2, SlidersHorizontal, ChevronRight, Link2 } from "lucide-react";
import { getCurrentMember } from "@/lib/auth";

const ITEMS = [
  { href: "/more/people", label: "People", body: "Who's in charge of what", icon: Users },
  { href: "/more/venue", label: "Venue", body: "Floor plan and pins", icon: Map },
  { href: "/more/music", label: "Music", body: "Playlist, must-plays and do-not-plays", icon: Music2 },
  { href: "/more/settings", label: "Settings", body: "Wedding colors and notifications", icon: SlidersHorizontal },
];

export default async function MorePage() {
  const { member } = await getCurrentMember();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-[36px] leading-tight">More</h1>
      <div className="flex flex-col gap-3">
        {ITEMS.map(({ href, label, body, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ background: "var(--accent-tint)", color: "var(--accent)" }}
            >
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="block font-medium">{label}</span>
              <span className="block text-sm" style={{ color: "var(--muted)" }}>
                {body}
              </span>
            </span>
            <ChevronRight size={18} style={{ color: "var(--muted)" }} aria-hidden="true" />
          </Link>
        ))}
        {member?.is_admin && (
          <Link
            href="/more/invite"
            className="flex items-center gap-3 rounded-2xl border p-4"
            style={{ borderColor: "var(--line)", background: "var(--surface)" }}
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ background: "var(--accent-tint)", color: "var(--accent)" }}
            >
              <Link2 size={20} aria-hidden="true" />
            </span>
            <span className="flex-1">
              <span className="block font-medium">Invite someone</span>
              <span className="block text-sm" style={{ color: "var(--muted)" }}>
                Create a link that sets up their role
              </span>
            </span>
            <ChevronRight size={18} style={{ color: "var(--muted)" }} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
