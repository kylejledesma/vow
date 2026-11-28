import { BackHeader } from "@/components/BackHeader";
import { EmptyState } from "@/components/EmptyState";

export default function PeoplePage() {
  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="People" />
      <EmptyState title="No members yet" body="Everyone in the wedding party will be listed here." />
    </div>
  );
}
