import { foundingUpgrade, offer } from "@/lib/offer";
import { getPriceId, getStripe } from "@/lib/stripe";

// Exactly what Stripe would charge if this monthly member moved to annual today.
// Used by the confirmation page and re-checked right before the real charge.
export async function previewAnnualUpgrade(subscriptionId: string) {
  const stripe = getStripe();
  const sub = await stripe.subscriptions.retrieve(subscriptionId, {
    expand: ["default_payment_method", "customer.invoice_settings.default_payment_method"],
  });
  const item = sub.items.data[0];
  if (!item || !["active", "trialing", "past_due"].includes(sub.status)) return null;
  const founding = foundingUpgrade(sub.created * 1000);
  const price = await getPriceId("annual", founding);
  const customerObj = typeof sub.customer === "string" ? null : sub.customer;
  const customer = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  // The card they paid with, so the page can say "your Visa ending 4242" instead of a vague "card on file".
  const pm = [sub.default_payment_method, customerObj && "invoice_settings" in customerObj ? customerObj.invoice_settings?.default_payment_method : null].find(
    (x) => x && typeof x !== "string",
  );
  const c = pm && typeof pm !== "string" ? pm.card : null;
  const card = c ? { brand: c.brand.charAt(0).toUpperCase() + c.brand.slice(1), last4: c.last4 } : null;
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
    // Tax only exists on subscriptions started with Stripe Tax on (Canadian buyers); 0 for everyone else.
    tax: Math.max(0, preview.total - (preview.total_excluding_tax ?? preview.total)),
    founding,
    card,
    credit,
    charges,
    currency: (preview.currency ?? offer.currency).toUpperCase(),
    renews: periodEnd ? new Date(periodEnd * 1000) : null,
  };
}

export function money(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}
