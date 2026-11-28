import { EmptyState } from "@/components/EmptyState";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="eyebrow">Hi there</p>
        <h1 className="font-serif text-[36px] leading-tight">Vow</h1>
      </div>
      <EmptyState
        title="Home is coming together"
        body="Pinned announcements and your next schedule item will show up here once a wedding is connected."
      />
    </div>
  );
}
