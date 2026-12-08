import { NextResponse, type NextRequest } from "next/server";
import { checkoutOpen, foundingPricing, type PlanId } from "@/lib/offer";
import { hasStripe, siteUrl } from "@/lib/env";
import { getPriceId, getStripe } from "@/lib/stripe";
import { getViewer } from "@/lib/members";
import { getSettings, reelReviewsLeft, REEL_REVIEWS, REEL_REVIEWS_OPEN } from "@/lib/settings";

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
  const tax = process.env.STRIPE_AUTOMATIC_TAX === "true";
  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    automatic_tax: { enabled: tax },
    billing_address_collection: tax ? "required" : "auto",
    success_url: `${base}/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/creator-breakdown#pricing`,
    ...(plan === "annual" && (await getSettings()).reelReviewBonus && (await reelReviewsLeft()) > 0
      ? { custom_text: { submit: { message: REEL_REVIEWS_OPEN < REEL_REVIEWS ? `The first ${REEL_REVIEWS_OPEN} annual members (cut from ${REEL_REVIEWS}) get a Reel reviewed by Martin, delivered before January 1, 2027. You'll get the details by email after you join.` : `First ${REEL_REVIEWS} annual members get a Reel reviewed by Martin, delivered before January 1, 2027. You'll get the details by email after you join.` } } }
      : {}),
  });
  return NextResponse.redirect(session.url!, 303);
}
