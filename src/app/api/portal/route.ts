import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { siteUrl } from "@/lib/env";
import { getViewer } from "@/lib/members";
import { getStripe } from "@/lib/stripe";

// "Manage billing" on the account page: Stripe's own page to change card, see invoices and update details.
// Cancelling goes through /account/cancel first (Martin, Dec 11: warn members they lose the founding price),
// so "Manage billing" uses a portal setup without the cancel button. "Cancel anyway" on that page posts
// here with flow=cancel and lands straight on Stripe's cancel screen.
export async function POST(request: NextRequest) {
  const base = siteUrl(request.headers);
  const viewer = await getViewer();
  const member = viewer?.member;
  const customer = member?.stripe_customer_id;
  if (!customer) return NextResponse.redirect(`${base}/account`, 303);
  const form = await request.formData().catch(() => null);
  const stripe = getStripe();

  if (form?.get("flow") === "cancel" && member?.stripe_subscription_id) {
    // Already cancelling (or Stripe refuses the flow): fall through to the normal billing page.
    const session = await stripe.billingPortal.sessions.create({
      customer,
      return_url: `${base}/account`,
      flow_data: {
        type: "subscription_cancel",
        subscription_cancel: { subscription: member.stripe_subscription_id },
        after_completion: { type: "redirect", redirect: { return_url: `${base}/account?cancelled=1` } },
      },
    }).catch((err) => {
      console.error("cancel flow failed", err);
      return null;
    });
    if (session) return NextResponse.redirect(session.url, 303);
  }

  let configuration: string | undefined;
  try {
    configuration = await noCancelConfiguration(stripe, base);
  } catch (err) {
    // If Stripe refuses the custom setup, fall back to the default portal rather than block billing.
    console.error("portal configuration failed", err);
  }
  // From the upgrade confirm page ("use a different card"): come back to that page, which then shows the new card.
  const back = form?.get("back") === "upgrade" ? "/account/upgrade" : "/account";
  const session = await stripe.billingPortal.sessions.create({
    customer,
    return_url: `${base}${back}`,
    ...(configuration ? { configuration } : {}),
  });
  return NextResponse.redirect(session.url, 303);
}

// A portal setup with no cancel button, made once and found again by its metadata.
async function noCancelConfiguration(stripe: Stripe, base: string) {
  for await (const c of stripe.billingPortal.configurations.list({ active: true, limit: 100 })) {
    if (c.metadata?.app === "cm-no-cancel") return c.id;
  }
  const created = await stripe.billingPortal.configurations.create({
    business_profile: {},
    default_return_url: `${base}/account`,
    features: {
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["name", "address", "tax_id"] },
      subscription_cancel: { enabled: false },
      subscription_update: { enabled: false },
    },
    metadata: { app: "cm-no-cancel" },
  });
  return created.id;
}
