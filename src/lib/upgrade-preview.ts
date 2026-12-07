import { foundingPricing, offer } from "@/lib/offer";
import { getPriceId, getStripe } from "@/lib/stripe";

// Exactly what Stripe would charge if this monthly member moved to annual today.
// Used by the confirmation page and re-checked right before the real charge.
export async function previewAnnualUpgrade(subscriptionId: string) {
  const stripe = getStripe();
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const item = sub.items.data[0];
  if (!item || !["active", "trialing", "past_due"].includes(sub.status)) return null;
  const price = await getPriceId("annual", foundingPricing());
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const preview = await stripe.invoices.createPreview({
    customer,
    subscription: sub.id,
    subscription_details: {
      items: [{ id: item.id, price }],
      billing_cycle_anchor: { type: "now" },
      proration_behavior: "always_invoice",
    },
  });
  const lines = preview.lines.data;
  const credit = lines.filter((l) => l.amount < 0).reduce((n, l) => n - l.amount, 0);
  const charges = lines.filter((l) => l.amount > 0).reduce((n, l) => n + l.amount, 0);
  const periodEnd = Math.max(0, ...lines.filter((l) => l.amount > 0).map((l) => l.period?.end ?? 0));
  return {
    amountDue: preview.amount_due,
    credit,
    charges,
    currency: (preview.currency ?? offer.currency).toUpperCase(),
    renews: periodEnd ? new Date(periodEnd * 1000) : null,
  };
}

export function money(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}
