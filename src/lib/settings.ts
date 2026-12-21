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
  whatsNew: WhatsNew; // Note to members at the top of the Library. Empty text hides it.
  topRated: string[] | null; // Slugs of the "Top rated" breakdowns in the Library, in order. null = never picked (use the defaults).
};

// Until Martin picks in Admin, "Top rated" is these creators, in this order (matched on handle or slug).
export const DEFAULT_TOP_RATED = ["nategaffney", "lanaisaa", "haileyvanrenen"];
// true = members see the Top rated row in the Library; false = admins only.
export const TOP_RATED_OPEN_TO_MEMBERS = true;
export const TOP_RATED_MAX = 3;

// The top rated breakdowns out of the ones that are live, in Martin's order.
export function pickTopRated<T extends { slug: string; creator_handle: string | null }>(rows: T[], picked: string[] | null): T[] {
  const clean = (v: string | null) => (v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const out: T[] = [];
  for (const want of picked ?? DEFAULT_TOP_RATED) {
    const w = clean(want);
    const hit = picked
      ? rows.find((r) => r.slug === want)
      : rows.find((r) => clean(r.creator_handle) === w || clean(r.slug) === w) ??
        rows.find((r) => clean(r.slug).includes(w.slice(0, 6)) || clean(r.creator_handle).includes(w.slice(0, 6)));
    if (hit && !out.includes(hit)) out.push(hit);
  }
  return out.slice(0, TOP_RATED_MAX);
}

export type WhatsNew = { text: string; date: string };

export type SeriesEpisode = { title: string; video: string };

const DEFAULTS: Settings = { reelReviewBonus: true, proofQuotes: [], salesVideoUrl: "", seriesEpisodes: [], whatsNew: { text: "", date: "" }, topRated: null };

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
    whatsNew: readWhatsNew(map.get("whats_new")),
    topRated: Array.isArray(map.get("top_rated"))
      ? (map.get("top_rated") as unknown[]).filter((v): v is string => typeof v === "string")
      : null,
  };
}

function readWhatsNew(v: unknown): WhatsNew {
  const o = (v && typeof v === "object" ? v : {}) as Partial<WhatsNew>;
  return { text: typeof o.text === "string" ? o.text : "", date: typeof o.date === "string" ? o.date : "" };
}

export async function setSetting(
  key: "reel_review_bonus" | "proof_quotes" | "sales_video_url" | "series_episodes" | "whats_new" | "top_rated",
  value: unknown,
) {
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

export const REEL_REVIEWS = 100;

// How many of the first-100 Reel reviews are left: 100 minus the real number of annual members
// who joined since the cart opened. Never a made-up number.
export async function reelReviewsLeft(): Promise<number> {
  if (!hasSupabase()) return REEL_REVIEWS;
  const { count, error } = await createAdminClient()
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("plan", "annual")
    .gte("created_at", new Date(offer.checkoutOpens).toISOString());
  if (error) return REEL_REVIEWS;
  return Math.max(0, REEL_REVIEWS - (count ?? 0));
}

// Real number of paying members (no free/comp memberships) who joined since the cart opened (shown on the v2 sales page). 0 if unknown.
export async function launchMemberCount(): Promise<number> {
  if (!hasSupabase()) return 0;
  const { count, error } = await createAdminClient()
    .from("members")
    .select("*", { count: "exact", head: true })
    .in("status", ["active", "trialing"])
    .in("plan", ["monthly", "annual"])
    .gte("created_at", new Date(offer.checkoutOpens).toISOString());
  return error ? 0 : (count ?? 0);
}
