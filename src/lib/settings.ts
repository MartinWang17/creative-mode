import { hasSupabase } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import { offer } from "@/lib/offer";

// Small switches Martin flips in Admin, stored in Supabase (table site_settings).
// If the table isn't there yet, the Reel review bonus shows (Martin turns it off at 100) and the rest is empty.
export type Settings = {
  reelReviewBonus: boolean; // "First 100 annual members get a Reel reviewed by Martin"
  proofQuotes: string[]; // Praise next to the guarantee, one quote per line in Admin
  salesVideoUrl: string; // YouTube or Vimeo link for the video at the top of the sales page
  seriesEpisodes: SeriesEpisode[]; // /series: per episode, an optional title override and the video link
};

export type SeriesEpisode = { title: string; video: string };

const DEFAULTS: Settings = { reelReviewBonus: true, proofQuotes: [], salesVideoUrl: "", seriesEpisodes: [] };

export async function getSettings(): Promise<Settings> {
  if (!hasSupabase()) return DEFAULTS;
  const { data, error } = await createAdminClient().from("site_settings").select("key, value");
  if (error || !data) return DEFAULTS;
  const map = new Map(data.map((r) => [r.key as string, r.value as unknown]));
  return {
    reelReviewBonus: map.has("reel_review_bonus") ? map.get("reel_review_bonus") === true : true,
    proofQuotes: Array.isArray(map.get("proof_quotes")) ? (map.get("proof_quotes") as string[]) : [],
    salesVideoUrl: typeof map.get("sales_video_url") === "string" ? (map.get("sales_video_url") as string) : "",
    seriesEpisodes: Array.isArray(map.get("series_episodes"))
      ? (map.get("series_episodes") as Partial<SeriesEpisode>[]).map((e) => ({
          title: typeof e?.title === "string" ? e.title : "",
          video: typeof e?.video === "string" ? e.video : "",
        }))
      : [],
  };
}

export async function setSetting(key: "reel_review_bonus" | "proof_quotes" | "sales_video_url" | "series_episodes", value: unknown) {
  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return error;
}

// Turns a YouTube or Vimeo link into its embed URL. Anything else returns null (and nothing is shown).
export function videoEmbedUrl(link: string): string | null {
  let u: URL;
  try {
    u = new URL(link.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1] ?? null;
  }
  if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(\d{6,12})(?:\/([0-9a-f]+))?/);
    if (m) return `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ""}`;
  }
  return null;
}

export const REEL_REVIEWS = 100; // what was first promised
// Martin (Dec 8, 9:30am): cut to 50. The page shows 100 crossed out, and the bar shows the cut 50 as
// a hatched "cut" block, so nobody reads it as 50 already claimed. Set back to 100 to undo the cut.
export const REEL_REVIEWS_OPEN = 50;

// How many of the open Reel reviews are left: REEL_REVIEWS_OPEN minus the real number of annual members
// who joined since the cart opened. Never a made-up number.
export async function reelReviewsLeft(): Promise<number> {
  if (!hasSupabase()) return REEL_REVIEWS_OPEN;
  const { count, error } = await createAdminClient()
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("plan", "annual")
    .gte("created_at", new Date(offer.checkoutOpens).toISOString());
  if (error) return REEL_REVIEWS_OPEN;
  return Math.max(0, REEL_REVIEWS_OPEN - (count ?? 0));
}
