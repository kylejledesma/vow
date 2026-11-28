import { EmptyState } from "@/components/EmptyState";

export default function ChatPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-serif text-[36px] leading-tight">Chats</h1>
      <EmptyState
        title="No channels yet"
        body="You'll see the channels you've been added to here once you join a wedding."
      />
    </div>
  );
}
