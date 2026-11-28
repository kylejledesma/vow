import { BackHeader } from "@/components/BackHeader";
import { EmptyState } from "@/components/EmptyState";

export default function MusicPage() {
  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="Music" />
      <EmptyState title="No songs yet" body="Suggested songs and the must-play list will appear here." />
    </div>
  );
}
