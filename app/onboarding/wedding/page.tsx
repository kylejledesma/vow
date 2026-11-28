import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { WeddingForm } from "./WeddingForm";

export default async function WeddingOnboardingPage() {
  const { user, member } = await getCurrentMember();

  if (!user) redirect("/login");
  if (member) redirect("/home");

  return (
    <div className="app-shell px-5 pt-16">
      <p className="eyebrow">Set up your wedding</p>
      <h1 className="mt-1 font-serif text-[36px] leading-tight">Welcome to Vow</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
        A few details and your coordination hub is ready. You can invite your wedding party next.
      </p>
      <WeddingForm />
    </div>
  );
}
