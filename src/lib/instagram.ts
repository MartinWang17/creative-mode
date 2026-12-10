import { createAdminClient } from "@/lib/supabase/server";
import { cleanHandle } from "@/lib/votes";

// Buyer Instagram tracker (Martin, Dec 10 2026): every buyer's handle, checked once a day, so Martin can spot
// members who are popping off and ask them for a testimonial. Data comes from ScrapeCreators
// (SCRAPECREATORS_API_KEY in Vercel). Each check costs 1 credit per handle, and each handle is checked
// every CHECK_EVERY_DAYS days (default 7, Martin Dec 10) to keep credits low.

export { cleanHandle };

// "Popping off" = a Reel from the last 14 days with at least 10K views and 3x the member's usual views,
// or followers up 20% (and at least 1,000) since the first check.
export const POP = { days: 14, minViews: 10_000, ratio: 3, followerGrowth: 0.2, minFollowerGain: 1_000 };

export type IgCheck = {
  handle: string;
  checked_at: string;
  followers: number | null;
  best_views: number | null;
  best_url: string | null;
  best_caption: string | null;
  best_posted_at: string | null;
  usual_views: number | null;
  ratio: number | null;
  popping: boolean;
  error: string | null;
};

export const checkEveryDays = () => Math.max(1, Number(process.env.CHECK_EVERY_DAYS) || 7);

export const hasScrapeCreators = () => Boolean(process.env.SCRAPECREATORS_API_KEY);

// Saves a member's handle. Returns false if it doesn't look like an Instagram handle.
export async function saveInstagram(email: string, raw: string) {
  const handle = cleanHandle(raw);
  if (!handle) return false;
  // Upsert: on the welcome page the handle can arrive before Stripe's webhook has created the member row.
  const { error } = await createAdminClient()
    .from("members")
    .upsert({ email: email.toLowerCase(), instagram: handle, instagram_added_at: new Date().toISOString() }, { onConflict: "email" });
  if (error) throw error;
  return true;
}

async function sc(path: string) {
  const res = await fetch(`https://api.scrapecreators.com${path}`, {
    headers: { "x-api-key": process.env.SCRAPECREATORS_API_KEY! },
    cache: "no-store",
  });
  return (await res.json().catch(() => null)) as Record<string, unknown> | null;
}

function middle(nums: number[]) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

// Looks up one handle: followers, the best Reel of the last 14 days, and the member's usual views.
export async function checkHandle(handle: string, firstFollowers: number | null): Promise<Omit<IgCheck, "checked_at">> {
  const empty = { handle, followers: null, best_views: null, best_url: null, best_caption: null, best_posted_at: null, usual_views: null, ratio: null, popping: false };
  const profile = await sc(`/v1/instagram/profile?handle=${encodeURIComponent(handle)}`);
  const user = (profile?.data as { user?: Record<string, unknown> } | undefined)?.user;
  if (!user) return { ...empty, error: String(profile?.message ?? profile?.error ?? "profile not found") };
  const followers = (user.edge_followed_by as { count?: number } | undefined)?.count ?? null;
  if (user.is_private) return { ...empty, followers, error: "private account" };

  // The profile already includes the latest 12 posts with view counts (same numbers as the Reels tab),
  // so one call (1 credit) is enough.
  type Node = { shortcode?: string; is_video?: boolean; video_view_count?: number; taken_at_timestamp?: number; edge_media_to_caption?: { edges?: { node?: { text?: string } }[] } };
  const edges = (user.edge_owner_to_timeline_media as { edges?: { node?: Node }[] } | undefined)?.edges ?? [];
  type Media = { code?: string; play_count?: number; taken_at?: number; caption?: { text?: string } | null };
  // Pinned posts come first and out of date order (Instagram doesn't mark them here): drop any post that is
  // older than a post listed after it, so pinned old hits don't skew "usual".
  const nodes = edges.map((e) => e.node).filter((n): n is Node => !!n);
  const unpinned = nodes.filter((n, i) => !nodes.slice(i + 1).some((m) => (m.taken_at_timestamp ?? 0) > (n.taken_at_timestamp ?? 0)));
  const items: Media[] = unpinned
    .filter((n) => !!n.is_video)
    .map((n) => ({
      code: n.shortcode,
      play_count: n.video_view_count ?? 0,
      taken_at: n.taken_at_timestamp,
      caption: { text: n.edge_media_to_caption?.edges?.[0]?.node?.text },
    }));
  const views = (m: Media) => m.play_count ?? 0;
  const usual = middle(items.map(views));
  const since = Date.now() / 1000 - POP.days * 86400;
  const best = items.filter((m) => (m.taken_at ?? 0) >= since).sort((a, b) => views(b) - views(a))[0];
  const bestViews = best ? views(best) : null;
  const ratio = bestViews != null && usual ? Math.round((bestViews / usual) * 10) / 10 : null;
  const reelPop = bestViews != null && bestViews >= POP.minViews && (ratio ?? 0) >= POP.ratio;
  const followerPop =
    followers != null &&
    firstFollowers != null &&
    followers - firstFollowers >= POP.minFollowerGain &&
    followers >= firstFollowers * (1 + POP.followerGrowth);
  return {
    handle,
    followers,
    best_views: bestViews,
    best_url: best?.code ? `https://www.instagram.com/reel/${best.code}/` : null,
    best_caption: best?.caption?.text?.slice(0, 140) ?? null,
    best_posted_at: best?.taken_at ? new Date(best.taken_at * 1000).toISOString() : null,
    usual_views: usual,
    ratio,
    popping: reelPop || followerPop,
    error: items.length ? null : "no Reels found",
  };
}

const ACTIVE = ["active", "trialing", "past_due"];

// Checks every active buyer's handle that is due (last checked CHECK_EVERY_DAYS ago, minus a few hours of slack). Stops before the time
// budget runs out; whatever is left gets picked up on the next run.
export async function runDailyCheck({ budgetMs = 250_000, force = false } = {}) {
  const started = Date.now();
  const db = createAdminClient();
  const { data: members, error } = await db
    .from("members")
    .select("instagram, status")
    .not("instagram", "is", null)
    .in("status", ACTIVE);
  if (error) throw error;
  const handles = [...new Set((members ?? []).map((m) => m.instagram as string))];
  const { data: past } = await db
    .from("ig_checks")
    .select("handle, checked_at, followers")
    .in("handle", handles.length ? handles : ["-"])
    .order("checked_at", { ascending: true });
  const first = new Map<string, number | null>();
  const last = new Map<string, number>();
  for (const p of past ?? []) {
    if (!first.has(p.handle) && p.followers != null) first.set(p.handle, p.followers);
    last.set(p.handle, new Date(p.checked_at).getTime());
  }
  const due = handles.filter((h) => force || Date.now() - (last.get(h) ?? 0) > (checkEveryDays() * 24 - 4) * 3600_000);

  const results: Omit<IgCheck, "checked_at">[] = [];
  let i = 0;
  const worker = async () => {
    while (i < due.length && Date.now() - started < budgetMs) {
      const h = due[i++];
      try {
        results.push(await checkHandle(h, first.get(h) ?? null));
      } catch (err) {
        results.push({ handle: h, followers: null, best_views: null, best_url: null, best_caption: null, best_posted_at: null, usual_views: null, ratio: null, popping: false, error: String(err).slice(0, 200) });
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  if (results.length) {
    const { error: insertError } = await db.from("ig_checks").insert(results);
    if (insertError) throw insertError;
  }
  return { checked: results.length, due: due.length, popping: results.filter((r) => r.popping) };
}

export type TrackerRow = {
  email: string;
  plan: string | null;
  status: string | null;
  joined: string;
  instagram: string | null;
  latest: IgCheck | null;
  firstFollowers: number | null;
  poppingSince: string | null;
};

// Everything the admin tracker page shows. missing = the SQL hasn't been run yet.
export async function trackerRows(): Promise<{ rows: TrackerRow[]; missing: boolean }> {
  const db = createAdminClient();
  const { data: members, error } = await db
    .from("members")
    .select("email, plan, status, created_at, instagram")
    .neq("plan", "comp")
    .order("created_at", { ascending: false });
  if (error) return { rows: [], missing: true };
  const { data: checks, error: checksError } = await db
    .from("ig_checks")
    .select("*")
    .order("checked_at", { ascending: true })
    .limit(20000);
  if (checksError) return { rows: [], missing: true };
  const byHandle = new Map<string, IgCheck[]>();
  for (const c of (checks ?? []) as IgCheck[]) byHandle.set(c.handle, [...(byHandle.get(c.handle) ?? []), c]);
  const rows = (members ?? []).map((m) => {
    const list = m.instagram ? byHandle.get(m.instagram) ?? [] : [];
    const latest = list[list.length - 1] ?? null;
    // When the current popping streak started (for "new today").
    let poppingSince: string | null = null;
    for (let k = list.length - 1; k >= 0 && list[k].popping; k--) poppingSince = list[k].checked_at;
    return {
      email: m.email as string,
      plan: m.plan as string | null,
      status: m.status as string | null,
      joined: m.created_at as string,
      instagram: m.instagram as string | null,
      latest,
      firstFollowers: list.find((c) => c.followers != null)?.followers ?? null,
      poppingSince,
    };
  });
  return { rows, missing: false };
}
