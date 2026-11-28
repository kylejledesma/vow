"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageCircle, Calendar, CheckCircle2, MoreHorizontal } from "lucide-react";
import clsx from "clsx";
import { isTabActive } from "@/lib/nav";

const TABS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/schedule", label: "Schedule", icon: Calendar },
  { href: "/tasks", label: "Tasks", icon: CheckCircle2 },
  { href: "/more", label: "More", icon: MoreHorizontal },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="sticky bottom-0 z-10 flex border-t bg-surface"
      style={{ borderColor: "var(--line)" }}
    >
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = isTabActive(pathname ?? "", href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex flex-1 flex-col items-center justify-center gap-1 py-2 text-xs"
            style={{ color: active ? "var(--accent)" : "var(--muted)" }}
          >
            <Icon size={22} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
            <span className={clsx(active && "font-medium")}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
