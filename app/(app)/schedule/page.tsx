import { EmptyState } from "@/components/EmptyState";

export default function SchedulePage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-[36px] leading-tight">Schedule</h1>
      <EmptyState
        title="No schedule yet"
        body="Events tagged to your teams will appear here, grouped by day."
      />
    </div>
  );
}
