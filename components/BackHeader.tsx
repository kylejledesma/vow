"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function BackHeader({ title, href = "/more" }: { title: string; href?: string }) {
  return (
    <div className="mb-6 flex items-center gap-2">
      <Link
        href={href}
        aria-label="Back"
        className="flex h-11 w-11 items-center justify-center rounded-full"
        style={{ color: "var(--ink)" }}
      >
        <ChevronLeft size={22} aria-hidden="true" />
      </Link>
      <h1 className="font-serif text-[32px] leading-tight">{title}</h1>
    </div>
  );
}
