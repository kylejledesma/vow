import { redirect } from "next/navigation";
import { TabBar } from "@/components/TabBar";
import { getCurrentMember } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, member } = await getCurrentMember();

  if (!user) redirect("/login");
  if (!member) redirect("/onboarding/wedding");

  return (
    <div className="app-shell">
      <main className="flex-1 overflow-y-auto px-5 pb-6 pt-6">{children}</main>
      <TabBar />
    </div>
  );
}
