import { createAdminClient } from "@/lib/supabase/server";

// "Vote for your creator": one private vote per member per calendar month (Eastern time).

export function currentMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit" }).formatToParts(now);
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}`;
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function isMonth(s: string | undefined | null): s is string {
  return !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

// Turns "@Martin.Wang", "instagram.com/martinwang.mp4/", "https://www.tiktok.com/@x?lang=en" into one handle
// so the same creator always counts together. Returns null if it doesn't look like a handle.
export function cleanHandle(raw: string): string | null {
  let s = raw.trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^https?:\/\//, "").replace(/^(www\.|m\.)/, "");
  const site = s.match(/^(instagram\.com|tiktok\.com|youtube\.com|threads\.net|x\.com|twitter\.com)\/(.*)$/);
  if (site) s = site[2];
  if (/\s/.test(s.split(/[?#]/)[0] ?? "")) return null;
  s = s.split(/[/?#]/)[0] ?? "";
  s = s.replace(/^@+/, "").replace(/\.+$/, "");
  if (!/^[a-z0-9._]{1,30}$/.test(s) || /^\.+$/.test(s)) return null;
  return s;
}

export async function myVote(email: string, month = currentMonth()) {
  const { data, error } = await createAdminClient()
    .from("creator_votes")
    .select("handle, updated_at")
    .eq("email", email)
    .eq("month", month)
    .maybeSingle<{ handle: string; updated_at: string }>();
  return { vote: data ?? null, missing: !!error };
}

export async function voteTally(month: string) {
  const { data, error } = await createAdminClient()
    .from("creator_votes")
    .select("email, handle, updated_at")
    .eq("month", month)
    .order("updated_at", { ascending: false })
    .returns<{ email: string; handle: string; updated_at: string }[]>();
  const rows = data ?? [];
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.handle, (counts.get(r.handle) ?? 0) + 1);
  const tally = [...counts.entries()].map(([handle, votes]) => ({ handle, votes })).sort((a, b) => b.votes - a.votes || a.handle.localeCompare(b.handle));
  return { rows, tally, missing: !!error };
}

export async function voteMonths() {
  const { data } = await createAdminClient().from("creator_votes").select("month").returns<{ month: string }[]>();
  const set = new Set((data ?? []).map((r) => r.month));
  set.add(currentMonth());
  return [...set].sort().reverse();
}
