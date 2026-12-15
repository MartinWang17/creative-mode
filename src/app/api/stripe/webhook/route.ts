import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripe, syncSubscription } from "@/lib/stripe";
import { sendWelcomeEmail } from "@/lib/welcome-email";
import { saveInstagram } from "@/lib/instagram";
import { track } from "@vercel/analytics/server";

// Room for Kit retries when Kit is busy (launch day).
export const maxDuration = 60;

// Stripe calls this whenever a subscription starts, changes or ends.
export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode === "subscription" && typeof session.subscription === "string") {
        await syncSubscription(session.subscription, { kit: false });
        // Instagram handle from the optional checkout field (buyer tracker). Never fails the webhook.
        const ig = session.custom_fields?.find((f) => f.key === "instagram")?.text?.value;
        const buyer = session.customer_details?.email;
        if (ig && buyer) await saveInstagram(buyer, ig).catch((err) => console.error("save instagram failed", session.id, err));
        if (session.livemode) {
          const plan = (session.amount_subtotal ?? 0) >= 10000 ? "annual" : "monthly";
          await track("Purchase", { plan }).catch(() => {});
        }
        // A welcome email that fails must never fail the webhook (Stripe would retry and the member is already saved).
        try {
          await sendWelcomeEmail(session);
        } catch (err) {
          console.error("welcome email failed", session.id, err);
        }
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
      break;
  }
  return NextResponse.json({ received: true });
}
