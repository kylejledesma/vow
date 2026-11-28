import { TabBar } from "@/components/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <main className="flex-1 overflow-y-auto px-5 pb-6 pt-6">{children}</main>
      <TabBar />
    </div>
  );
}
