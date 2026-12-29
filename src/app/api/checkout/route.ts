import { NextResponse, type NextRequest } from "next/server";
import { checkoutOpen, foundingPricing, type PlanId } from "@/lib/offer";
import { hasStripe, siteUrl } from "@/lib/env";
import { getPriceId, getStripe } from "@/lib/stripe";
import { getViewer } from "@/lib/members";
import { getSettings, reelReviewsLeft } from "@/lib/settings";
import { track } from "@vercel/analytics/server";

// The pricing buttons post here; we send the buyer to Stripe's hosted checkout.
export async function POST(request: NextRequest) {
  const base = siteUrl(request.headers);
  const form = await request.formData();
  const plan = form.get("plan");
  if (plan !== "annual" && plan !== "monthly") {
    return NextResponse.redirect(`${base}/creator-breakdown#pricing`, 303);
  }
  const viewer = await getViewer();
  if (!hasStripe() || !checkoutOpen(new Date(), !!viewer?.isAdmin)) {
    return NextResponse.redirect(`${base}/creator-breakdown#pricing`, 303);
  }

  const price = await getPriceId(plan as PlanId, foundingPricing());
  // Stripe Tax adds GST/HST on top of the price for buyers in places where we're registered (Canada).
  // Everyone else sees no tax line. Set STRIPE_AUTOMATIC_TAX=false in Vercel to switch it off.
  const tax = process.env.STRIPE_AUTOMATIC_TAX !== "false";
  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    // Logged-in visitors buy on the email they log in with (stops Apple Pay swapping in another one).
    ...(viewer?.email ? { customer_email: viewer.email } : {}),
    automatic_tax: { enabled: tax },
    // "auto" lets Checkout ask only for what the tax calculation needs (country and postal code).
    billing_address_collection: "auto",
    // Buyer Instagram tracker: optional handle so Martin can cheer on (and spot) members who pop off.
    custom_fields: [
      { key: "instagram", label: { type: "custom", custom: "Your Instagram handle (optional)" }, type: "text", optional: true },
    ],
    success_url: `${base}/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/creator-breakdown#pricing`,
    ...(plan === "annual" && (await getSettings()).reelReviewBonus && (await reelReviewsLeft()) > 0
      ? { custom_text: { submit: { message: "First 100 annual members get a Reel reviewed by Martin, delivered before January 1, 2027. You'll get the details by email after you join." } } }
      : {}),
  });
  // Funnel step 2 in Vercel Analytics > Events (step 1 "Join clicked", step 3 "Purchase").
  await track("Checkout started", { plan }).catch(() => {});
  return NextResponse.redirect(session.url!, 303);
}
