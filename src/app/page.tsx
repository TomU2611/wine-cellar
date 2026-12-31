import { redirect } from "next/navigation";
import { CellarDashboard } from "@/components/CellarDashboard";
import { createClient } from "@/lib/supabase/server";
import type { Wine } from "@/types/wine";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: wines, error } = await supabase
    .from("wines")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <CellarDashboard
      initialWines={(wines as Wine[]) || []}
      userId={user.id}
      loadFailed={Boolean(error)}
    />
  );
}