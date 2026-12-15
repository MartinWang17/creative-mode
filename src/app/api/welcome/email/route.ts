import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { siteUrl } from "@/lib/env";
import { syncBuyerInKit } from "@/lib/kit";
import { buyerState, getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

// "Use a different email" on the page buyers land on after paying (/welcome).
// Apple Pay, Google Pay and Link can fill in an email the buyer doesn't use (often their Apple ID).
// Holding the checkout session id (only the buyer's browser has it) lets them move their membership to
// another email within 48 hours of paying: Stripe customer, members row and Kit buyer tags all move.
const WINDOW_SECONDS = 48 * 3600;
const ACCESS = ["active", "trialing", "past_due"];

export async function POST(request: NextRequest) {
  const base = siteUrl(request.headers);
  const form = await request.formData();
  const sessionId = String(form.get("session_id") ?? "");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const back = (q: string) => NextResponse.redirect(`${base}/welcome?session_id=${encodeURIComponent(sessionId)}&${q}`, 303);

  if (!sessionId.startsWith("cs_")) return NextResponse.redirect(`${base}/login`, 303);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return back("email_error=invalid");

  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription", "customer"] });
    const sub = session.subscription as Stripe.Subscription | null;
    const customer = session.customer as Stripe.Customer | Stripe.DeletedCustomer | null;
    if (session.status !== "complete" || !sub || typeof sub === "string" || !customer || customer.deleted) {
      return back("email_error=session");
    }
    if (Date.now() / 1000 - session.created > WINDOW_SECONDS) return back("email_error=late");

    const old = (customer.email ?? session.customer_details?.email ?? "").toLowerCase();
    if (email === old) return back("email_moved=1");

    const db = createAdminClient();
    const { data: taken } = await db.from("members").select("status").eq("email", email).maybeSingle();
    if (taken && ACCESS.includes(taken.status ?? "")) return back("email_error=taken");
    if (taken) await db.from("members").delete().eq("email", email); // an old ended membership on that email

    await stripe.customers.update(customer.id, { email });
    const { error } = await db
      .from("members")
      .update({ email, updated_at: new Date().toISOString() })
      .eq("email", old)
      .eq("stripe_subscription_id", sub.id);
    if (error) throw error;

    const state = buyerState(sub);
    if (state) {
      try {
        await syncBuyerInKit(email, state, sub.livemode);
      } catch (err) {
        console.error("kit sync after email change failed", sub.id, err);
      }
    }
    console.log("membership email changed", sub.id);
    return back("email_moved=1");
  } catch (err) {
    console.error("welcome email change failed", sessionId, err);
    return back("email_error=failed");
  }
}
