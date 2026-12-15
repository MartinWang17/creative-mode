import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { clearBuyerInKit, syncBuyerInKit } from "@/lib/kit";
import { buyerState, getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { offer } from "@/lib/offer";

// Members change their login email from /account/email.
// How it stays safe: the new address gets a login link. Only after the person opens it (so they really own the
// new address and can't lock themselves out with a typo) does the membership move. The link carries a sealed
// ticket saying "move OLD to NEW before TIME"; nothing readable is in the URL and nothing is stored.
const TICKET_MINUTES = 60;
const ACCESS = ["active", "trialing", "past_due"];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function key() {
  const secret = process.env.SHARE_SECRET || process.env.SUPABASE_SECRET_KEY || "";
  if (!secret) throw new Error("no secret for email change tickets");
  return createHash("sha256").update(`email-change:${secret}`).digest();
}

export function sealTicket(oldEmail: string, newEmail: string, now = Date.now()) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify({ o: oldEmail, n: newEmail, x: now + TICKET_MINUTES * 60_000 }), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function openTicket(ticket: string, now = Date.now()): { oldEmail: string; newEmail: string } | null {
  try {
    const raw = Buffer.from(ticket, "base64url");
    if (raw.length < 30) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const data = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
    if (typeof data?.o !== "string" || typeof data?.n !== "string" || typeof data?.x !== "number") return null;
    if (data.x < now) return null;
    return { oldEmail: data.o, newEmail: data.n };
  } catch {
    return null;
  }
}

// Is the new address free to use? An address with a live membership of its own can't be taken over.
export async function emailTaken(email: string) {
  const { data } = await createAdminClient().from("members").select("status").eq("email", email).maybeSingle();
  return !!data && ACCESS.includes(data.status ?? "");
}

export type MoveResult = "done" | "taken" | "gone" | "failed";

// Moves a membership from one email to another: Stripe customer (so receipts and future syncs use the new one),
// the members row, the member's votes and Reel review, and the Kit buyer tags.
export async function moveMembership(oldEmail: string, newEmail: string): Promise<MoveResult> {
  const db = createAdminClient();
  const { data: row } = await db
    .from("members")
    .select("email, stripe_customer_id, stripe_subscription_id")
    .eq("email", oldEmail)
    .maybeSingle<{ email: string; stripe_customer_id: string | null; stripe_subscription_id: string | null }>();
  if (!row) {
    // Pressed twice, or the link was opened again: already moved counts as done.
    const { data: moved } = await db.from("members").select("email").eq("email", newEmail).maybeSingle();
    return moved ? "done" : "gone";
  }
  const { data: target } = await db.from("members").select("status").eq("email", newEmail).maybeSingle();
  if (target && ACCESS.includes(target.status ?? "")) return "taken";

  try {
    if (target) await db.from("members").delete().eq("email", newEmail); // an old ended membership on that address
    let sub: Stripe.Subscription | null = null;
    if (row.stripe_customer_id) {
      const stripe = getStripe();
      await stripe.customers.update(row.stripe_customer_id, { email: newEmail });
      if (row.stripe_subscription_id) {
        try {
          sub = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
        } catch (err) {
          console.error("email change: could not read subscription", row.stripe_subscription_id, err);
        }
      }
    }
    const { error } = await db
      .from("members")
      .update({ email: newEmail, updated_at: new Date().toISOString() })
      .eq("email", oldEmail);
    if (error) throw error;

    // Things saved under the member's email. A miss here never blocks the move.
    for (const table of ["creator_votes", "reel_reviews"]) {
      const { error: e } = await db.from(table).update({ email: newEmail }).eq("email", oldEmail);
      if (e) console.error(`email change: ${table} not moved`, e.message);
    }

    const state = sub ? buyerState(sub) : null;
    if (sub && state) {
      try {
        await syncBuyerInKit(newEmail, state, sub.livemode);
        await clearBuyerInKit(oldEmail, sub.livemode);
      } catch (err) {
        console.error("email change: kit sync failed", sub.id, err);
      }
    }
    console.log("membership email changed", row.stripe_subscription_id ?? "(no subscription)");
    return "done";
  } catch (err) {
    console.error("email change failed", err);
    return "failed";
  }
}

// Heads-up to the OLD address, so a change the member didn't make gets noticed. Needs RESEND_API_KEY; without it
// nothing is sent and nothing breaks.
export async function notifyOldEmail(oldEmail: string, newEmail: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const text = [
    "Hey,",
    "",
    `The login email for your Creator Breakdowns membership was just changed to ${newEmail}.`,
    "",
    "From now on, log in with that email. Receipts go there too.",
    "",
    `If you didn't do this, reply to this email or write to ${offer.supportEmail} right away and we'll fix it.`,
    "",
    "Martin",
  ].join("\n");
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `Creative Mode <${offer.supportEmail}>`,
        to: oldEmail,
        reply_to: offer.supportEmail,
        subject: "your login email was changed",
        text,
      }),
    });
    if (!res.ok) console.error("email change notice failed", res.status);
  } catch (err) {
    console.error("email change notice failed", err);
  }
}
