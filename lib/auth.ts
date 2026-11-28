import { createClient } from "@/lib/supabase/server";

export async function getCurrentMember() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { user: null, member: null } as const;

    const { data: member } = await supabase
      .from("members")
      .select("id, wedding_id, display_name, role_title, is_admin, is_music_master")
      .eq("user_id", user.id)
      .maybeSingle();

    return { user, member: member ?? null } as const;
  } catch (error) {
    // Supabase unreachable: fail closed to "signed out" rather than 500ing
    // every (app) route.
    console.error("Failed to resolve the current member", error);
    return { user: null, member: null } as const;
  }
}
