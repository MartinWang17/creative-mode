import Stripe from "stripe";
import { offer, type PlanId } from "@/lib/offer";
import { createAdminClient } from "@/lib/supabase/server";
import { syncBuyerInKit, type BuyerState } from "@/lib/kit";

let client: Stripe | null = null;
export function getStripe() {
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

// Prices are created in Stripe on first use and found again by lookup key,
// so nobody has to set up products by hand in the Stripe dashboard.
export async function getPriceId(planId: PlanId, founding: boolean) {
  const plan = offer.plans.find((p) => p.id === planId);
  if (!plan) throw new Error(`Unknown plan ${planId}`);
  const tier = founding ? "founding" : "public";
  const amount = plan[tier];
  // The 4-week monthly plan gets its own key so it never reuses the old calendar-month price.
  const cadence = plan.interval === "week" ? `_${plan.intervalCount}w` : "";
  const lookupKey = `${tier}_${plan.id}_${amount.cents}_${offer.currency}${cadence}`;

  const stripe = getStripe();
  const existing = await stripe.prices.list({ lookup_keys: [lookupKey], limit: 1 });
  if (existing.data[0]) return existing.data[0].id;

  const product = await findOrCreateProduct();
  const price = await stripe.prices.create({
    product,
    currency: offer.currency,
    unit_amount: amount.cents,
    recurring: { interval: plan.interval, interval_count: plan.intervalCount },
    lookup_key: lookupKey,
    nickname: `${tier === "founding" ? "Founding" : "Public"} ${plan.name}`,
    metadata: { plan: plan.id, tier },
  });
  return price.id;
}

async function findOrCreateProduct() {
  const stripe = getStripe();
  const found = await stripe.products.search({ query: "metadata['app']:'creator-breakdown'" });
  if (found.data[0]) return found.data[0].id;
  const product = await stripe.products.create({
    name: offer.product,
    description: `${offer.breakdownsPerMonth} deep creator breakdowns a month by Creative Mode.`,
    metadata: { app: "creator-breakdown" },
  });
  return product.id;
}

const ACCESS = ["active", "trialing", "past_due"];
const ENDED = ["canceled", "unpaid", "incomplete_expired"];

// What a subscription means for the buyer's tags. null = first payment still processing (not a buyer yet).
export function buyerState(sub: Stripe.Subscription): BuyerState | null {
  const item = sub.items.data[0];
  const meta = item?.price.metadata.plan;
  const plan = meta === "annual" || meta === "monthly" ? meta : item?.price.recurring?.interval === "year" ? "annual" : "monthly";
  if (ACCESS.includes(sub.status)) return { plan, state: sub.cancel_at_period_end || sub.cancel_at ? "cancelling" : "active" };
  if (ENDED.includes(sub.status)) return { plan: null, state: "cancelled" };
  return null;
}

// Copies a subscription's current state into the members table, then sets the buyer's Kit tags.
// kit: false skips Kit (checkout.session.completed: the subscription events right after it do Kit).
export async function syncSubscription(subscriptionId: string, { kit = true }: { kit?: boolean } = {}) {
  const stripe = getStripe();
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ["customer"] });
  const customer = sub.customer as Stripe.Customer | Stripe.DeletedCustomer;
  const email = "email" in customer && customer.email ? customer.email.toLowerCase() : null;
  if (!email) throw new Error(`Subscription ${sub.id} has no customer email`);

  const item = sub.items.data[0];
  const db = createAdminClient();
  const { data: existing } = await db
    .from("members")
    .select("plan, status, stripe_subscription_id")
    .eq("email", email)
    .maybeSingle();
  // A sandbox membership Martin turned into a free one (Admin) stays free: later test-mode events don't undo it.
  if (!sub.livemode && existing?.plan === "comp") return;
  // Someone who bought twice (say, an old cancelled monthly and a new annual): news about the OLD
  // subscription must not overwrite the active one or strip their tags.
  if (
    !ACCESS.includes(sub.status) &&
    existing?.stripe_subscription_id &&
    existing.stripe_subscription_id !== sub.id &&
    ACCESS.includes(existing.status ?? "")
  ) {
    return;
  }

  const { error } = await db.from("members").upsert(
    {
      email,
      stripe_customer_id: customer.id,
      stripe_subscription_id: sub.id,
      plan: item?.price.metadata.plan ?? item?.price.recurring?.interval ?? null,
      founding: item?.price.metadata.tier === "founding",
      status: sub.status,
      current_period_end: item ? new Date(item.current_period_end * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "email" },
  );
  if (error) throw error;

  // Kit tags for emails. A Kit hiccup must never block the membership itself (Admin can fix tags later).
  const state = buyerState(sub);
  if (kit && state) {
    try {
      await syncBuyerInKit(email, state, sub.livemode);
    } catch (err) {
      console.error("kit buyer sync failed", sub.id, err);
    }
  }
}

// Every live buyer's best current state, straight from Stripe (for Admin > "Fix buyer tags in Kit").
// If one email has several subscriptions, the one that gives access wins (active > cancelling > ended),
// and annual wins over monthly.
export async function allBuyerStates(): Promise<Map<string, BuyerState>> {
  const rank = (s: BuyerState) => (s.state === "active" ? 3 : s.state === "cancelling" ? 2 : 1) * 2 + (s.plan === "annual" ? 1 : 0);
  const out = new Map<string, BuyerState>();
  for await (const sub of getStripe().subscriptions.list({ status: "all", limit: 100, expand: ["data.customer"] })) {
    if (!sub.livemode) continue;
    const customer = sub.customer as Stripe.Customer | Stripe.DeletedCustomer;
    const email = "email" in customer && customer.email ? customer.email.toLowerCase() : null;
    const state = buyerState(sub);
    if (!email || !state) continue;
    const prev = out.get(email);
    if (!prev || rank(state) > rank(prev)) out.set(email, state);
  }
  return out;
}
