import { EmptyState } from "@/components/EmptyState";

export default function TasksPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-[36px] leading-tight">Tasks</h1>
      <EmptyState
        title="No tasks assigned"
        body="Tasks assigned to you will show up here with a due date and owner."
      />
    </div>
  );
}
