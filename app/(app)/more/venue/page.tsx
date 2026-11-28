import { BackHeader } from "@/components/BackHeader";
import { EmptyState } from "@/components/EmptyState";

export default function VenuePage() {
  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="Venue" />
      <EmptyState title="No floor plan yet" body="An admin can upload one once venue editing ships in Phase 3." />
    </div>
  );
}
