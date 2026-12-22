import { offer } from "@/lib/offer";
import { REEL_REVIEWS } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/server";

export type ReelReview = {
  id: string;
  email: string;
  reel_url: string;
  question: string | null;
  status: "waiting" | "done";
  created_at: string;
  done_at: string | null;
};

export const REVIEW_COLS = "id, email, reel_url, question, status, created_at, done_at";

// The emails of the first 100 annual members since checkout opened: the people the sales page promised a review.
// Same rule as the "x of 100 left" counter, so the two always agree.
export async function firstHundredEmails(): Promise<Set<string>> {
  const { data } = await createAdminClient()
    .from("members")
    .select("email, created_at")
    .eq("plan", "annual")
    .gte("created_at", new Date(offer.checkoutOpens).toISOString())
    .order("created_at", { ascending: true })
    .limit(REEL_REVIEWS);
  return new Set((data ?? []).map((m) => String(m.email).toLowerCase()));
}

// True when this member is one of the first 100 annual members (the only people who get a review).
export async function inFirstHundred(email: string): Promise<boolean> {
  return (await firstHundredEmails()).has(email.toLowerCase());
}

export async function myReviews(email: string) {
  const { data, error } = await createAdminClient()
    .from("reel_reviews")
    .select(REVIEW_COLS)
    .eq("email", email)
    .order("created_at", { ascending: false });
  return { rows: (data ?? []) as ReelReview[], missing: !!error };
}

export async function allReviews() {
  const { data, error } = await createAdminClient()
    .from("reel_reviews")
    .select(REVIEW_COLS)
    .order("created_at", { ascending: true });
  return { rows: (data ?? []) as ReelReview[], missing: !!error };
}

// A Reel link from Instagram, TikTok or YouTube. Returns the cleaned link, or null.
export function cleanReelUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  if (!["instagram.com", "tiktok.com", "vm.tiktok.com", "youtube.com", "youtu.be"].includes(host)) return null;
  u.protocol = "https:";
  return u.toString();
}
