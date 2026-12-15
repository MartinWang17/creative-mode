import { redirect } from "next/navigation";
import { hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The 7-day checklist links to "/7-day/scorecard". That address never existed on the site (the scorecard
// lives under Resources), so the link gave a 404 (member report, Dec 13). This sends /7-day/<name> to the
// resource whose address or title contains that name, and to the Resources page if there is none.
export default async function SevenDayLink({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const word = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (word && hasSupabase()) {
    const { data } = await createAdminClient()
      .from("resources")
      .select("slug, title, published")
      .eq("published", true)
      .or(`slug.ilike.%${word}%,title.ilike.%${word}%`)
      .order("sort", { ascending: true })
      .limit(1);
    const hit = data?.[0];
    if (hit?.slug) redirect(`/resources/${hit.slug}`);
  }
  redirect("/resources");
}
