import { BackHeader } from "@/components/BackHeader";
import { EmptyState } from "@/components/EmptyState";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <BackHeader title="Settings" />
      <EmptyState title="Settings coming soon" body="Notification preferences and wedding colors will live here." />
    </div>
  );
}
