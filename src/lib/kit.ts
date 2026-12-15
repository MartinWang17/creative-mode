// Kit (the email tool). Every free sign-up lands here with a tag, so Martin has one list.
// Key lives in Vercel as KIT_API_KEY. Optional: KIT_TAG (default "launch-list"),
// KIT_FORM_ID (a Kit form whose incentive email delivers the freebie).

const API = "https://api.kit.com/v4";

export const hasKit = () => Boolean(process.env.KIT_API_KEY);

// Kit allows about 120 API calls a minute. A busy minute (launch) can hit that, so a "slow down" (429)
// or a Kit server error is retried up to 3 times with a growing pause before giving up.
async function kit<T>(path: string, init?: RequestInit): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    let res: Response | null = null;
    let networkError: unknown = null;
    try {
      res = await fetch(`${API}${path}`, {
        ...init,
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "X-Kit-Api-Key": process.env.KIT_API_KEY!,
          ...(init?.headers ?? {}),
        },
        cache: "no-store",
      });
    } catch (err) {
      networkError = err;
    }
    const retryable = networkError || (res && (res.status === 429 || res.status >= 500));
    if (retryable && attempt < 3) {
      const after = Number(res?.headers.get("retry-after"));
      await new Promise((r) => setTimeout(r, after > 0 ? Math.min(after, 10) * 1000 : 1500 * (attempt + 1)));
      continue;
    }
    if (networkError) throw networkError;
    const text = await res!.text();
    if (!res!.ok) throw new Error(`Kit ${init?.method ?? "GET"} ${path.split("?")[0]} -> ${res!.status} ${text.slice(0, 300)}`);
    return (text ? JSON.parse(text) : {}) as T;
  }
}

type Tag = { id: number; name: string };

// Looks a tag up by name (ignoring case and spaces at the ends) and creates it if it's missing.
// No cache: a stale id from an earlier request is exactly the kind of bug we can't see.
export async function tagId(name: string, create = true): Promise<number | null> {
  const want = name.trim().toLowerCase();
  let cursor: string | null = null;
  do {
    const page: { tags?: Tag[]; pagination?: { has_next_page: boolean; end_cursor: string } } = await kit(
      `/tags?per_page=1000${cursor ? `&after=${encodeURIComponent(cursor)}` : ""}`,
    );
    const hit = (page.tags ?? []).find((t) => t.name.trim().toLowerCase() === want);
    if (hit) return hit.id;
    cursor = page.pagination?.has_next_page ? page.pagination.end_cursor : null;
  } while (cursor);
  if (!create) return null;
  const made: { tag?: Tag } = await kit("/tags", { method: "POST", body: JSON.stringify({ name: name.trim() }) });
  if (!made.tag?.id) throw new Error(`Kit tag "${name}" could not be created`);
  return made.tag.id;
}

export type KitStep = { step: string; ok: boolean; detail?: string };

// Creates (or finds) the subscriber, adds them to the delivery form if one is set, and tags them.
// Every step runs on its own, so one failure (say, a bad form id) can't stop the tags.
// Returns what happened; throws only if the subscriber itself couldn't be created.
export async function subscribeToKit(email: string, extraTags: string[] = []): Promise<KitStep[]> {
  const steps: KitStep[] = [];
  await kit("/subscribers", { method: "POST", body: JSON.stringify({ email_address: email }) });
  steps.push({ step: "subscriber", ok: true });

  const form = process.env.KIT_FORM_ID;
  if (form) {
    try {
      await kit(`/forms/${form}/subscribers`, { method: "POST", body: JSON.stringify({ email_address: email }) });
      steps.push({ step: `form ${form}`, ok: true });
    } catch (err) {
      steps.push({ step: `form ${form}`, ok: false, detail: String(err) });
    }
  }

  const tags = [...new Set([process.env.KIT_TAG || "launch-list", ...extraTags])];
  for (const t of tags) {
    try {
      const id = (await tagId(t))!;
      await kit(`/tags/${id}/subscribers`, { method: "POST", body: JSON.stringify({ email_address: email }) });
      steps.push({ step: `tag ${t} (#${id})`, ok: true });
    } catch (err) {
      steps.push({ step: `tag ${t}`, ok: false, detail: String(err) });
    }
  }
  const failed = steps.filter((s) => !s.ok);
  if (failed.length) console.error("kit subscribe: some steps failed", email, JSON.stringify(failed));
  return steps;
}

// How many subscribers carry each tag (null for a tag that doesn't exist yet, or if Kit isn't set up / errors).
// One tag listing plus one count per tag, and remembered for 60 seconds, so refreshing Admin on launch
// day doesn't eat into Kit's ~120 calls a minute that purchases need.
let countCache: { at: number; key: string; values: (number | null)[] } | null = null;
export async function tagCounts(names: string[]): Promise<(number | null)[]> {
  if (!hasKit()) return names.map(() => null);
  const key = names.join("|");
  if (countCache && countCache.key === key && Date.now() - countCache.at < 60_000) return countCache.values;
  try {
    const ids = await tagIds(names, false);
    const values = await Promise.all(
      names.map(async (n) => {
        const id = ids.get(n.trim().toLowerCase());
        if (!id) return 0;
        const res: { pagination?: { total_count?: number } } = await kit(
          `/tags/${id}/subscribers?include_total_count=true&per_page=1`,
        );
        return res.pagination?.total_count ?? null;
      }),
    );
    countCache = { at: Date.now(), key, values };
    return values;
  } catch (err) {
    console.error("kit tag counts failed", err);
    return names.map(() => null);
  }
}

// ---------- Buyer tags ----------
// Every Stripe event sets a buyer's FULL set of buyer tags (adds what's missing, removes what's wrong), so
// the tags always match Stripe no matter what order events arrive in or how often they repeat:
//   buyer             has ever bought (never removed)
//   buyer-active      has access right now: email this for "new breakdown is out" and other member news
//   buyer-annual      active on the annual plan        } one or the other while active,
//   buyer-monthly     active on the monthly plan       } neither once the membership has ended
//   buyer-cancelling  still active, but turned off renewal (access ends at the end of the period)
//   buyer-cancelled   membership has ended (cancelled, refunded and cancelled, or unpaid)
// Sandbox (test-mode) purchases use the same names starting "test-buyer", so tests never reach real emails.
// If Kit was down during an event, Admin > "Fix buyer tags in Kit" re-checks everyone against Stripe.
export type BuyerState = { plan: "annual" | "monthly" | null; state: "active" | "cancelling" | "cancelled" };

const BUYER_SUFFIXES = ["", "-active", "-annual", "-monthly", "-cancelling", "-cancelled"];
export const buyerTagNames = (prefix = "buyer") => BUYER_SUFFIXES.map((x) => prefix + x);

export function wantedBuyerTags(s: BuyerState, prefix = "buyer"): string[] {
  if (s.state === "cancelled") return [prefix, `${prefix}-cancelled`];
  const tags = [prefix, `${prefix}-active`];
  if (s.plan) tags.push(`${prefix}-${s.plan}`);
  if (s.state === "cancelling") tags.push(`${prefix}-cancelling`);
  return tags;
}

// Finds (and creates if missing) several tags with ONE listing call. Returns lowercased name -> id.
async function tagIds(names: string[], create = true): Promise<Map<string, number>> {
  const want = new Set(names.map((n) => n.trim().toLowerCase()));
  const found = new Map<string, number>();
  let cursor: string | null = null;
  do {
    const page: { tags?: Tag[]; pagination?: { has_next_page: boolean; end_cursor: string } } = await kit(
      `/tags?per_page=1000${cursor ? `&after=${encodeURIComponent(cursor)}` : ""}`,
    );
    for (const t of page.tags ?? []) {
      const key = t.name.trim().toLowerCase();
      if (want.has(key) && !found.has(key)) found.set(key, t.id);
    }
    cursor = page.pagination?.has_next_page ? page.pagination.end_cursor : null;
  } while (cursor);
  if (create) {
    for (const n of names) {
      const key = n.trim().toLowerCase();
      if (found.has(key)) continue;
      const made: { tag?: Tag } = await kit("/tags", { method: "POST", body: JSON.stringify({ name: n.trim() }) });
      if (!made.tag?.id) throw new Error(`Kit tag "${n}" could not be created`);
      found.set(key, made.tag.id);
    }
  }
  return found;
}

// Sets one buyer's tags to match their membership. About 3 Kit calls when nothing changed.
export async function syncBuyerInKit(email: string, s: BuyerState, live: boolean) {
  if (!hasKit()) return { added: [] as string[], removed: [] as string[] };
  const prefix = live ? "buyer" : "test-buyer";
  const all = buyerTagNames(prefix);
  const want = new Set(wantedBuyerTags(s, prefix));
  const ids = await tagIds(all);
  const made: { subscriber?: { id: number } } = await kit("/subscribers", {
    method: "POST",
    body: JSON.stringify({ email_address: email }),
  });
  const subscriberId = made.subscriber?.id;
  if (!subscriberId) throw new Error(`Kit gave no subscriber id for ${email}`);
  const current: { tags?: Tag[] } = await kit(`/subscribers/${subscriberId}/tags?per_page=1000`);
  const have = new Set((current.tags ?? []).map((t) => t.id));

  const added: string[] = [];
  const removed: string[] = [];
  for (const name of all) {
    const id = ids.get(name)!;
    if (want.has(name) && !have.has(id)) {
      await kit(`/tags/${id}/subscribers`, { method: "POST", body: JSON.stringify({ email_address: email }) });
      added.push(name);
    } else if (!want.has(name) && have.has(id)) {
      await kit(`/tags/${id}/subscribers/${subscriberId}`, { method: "DELETE" });
      removed.push(name);
    }
  }
  return { added, removed };
}

// Takes every buyer tag off an address (used when a member moves their membership to another email, so the
// old address stops getting member emails).
export async function clearBuyerInKit(email: string, live: boolean) {
  if (!hasKit()) return;
  const prefix = live ? "buyer" : "test-buyer";
  const ids = await tagIds(buyerTagNames(prefix), false);
  const found: { subscriber?: { id: number } } = await kit("/subscribers", {
    method: "POST",
    body: JSON.stringify({ email_address: email }),
  });
  const subscriberId = found.subscriber?.id;
  if (!subscriberId) return;
  const current: { tags?: Tag[] } = await kit(`/subscribers/${subscriberId}/tags?per_page=1000`);
  const have = new Set((current.tags ?? []).map((t) => t.id));
  for (const id of ids.values()) {
    if (have.has(id)) await kit(`/tags/${id}/subscribers/${subscriberId}`, { method: "DELETE" });
  }
}

// Admin "Fix buyer tags in Kit": compares every live buyer in Stripe with their Kit tags and fixes
// only the differences (a handful of calls, even with thousands of buyers). Safe to press any time.
// People who carry buyer tags but have no live Stripe subscription are left alone and only counted.
export async function reconcileBuyersInKit(states: Map<string, BuyerState>, deadline: number) {
  const all = buyerTagNames("buyer");
  const ids = await tagIds(all);
  // email -> Kit subscriber id, and tag name -> emails carrying it
  const subscriberIds = new Map<string, number>();
  const tagged = new Map<string, Set<string>>();
  for (const name of all) {
    const emails = new Set<string>();
    let cursor: string | null = null;
    do {
      const page: {
        subscribers?: { id: number; email_address: string }[];
        pagination?: { has_next_page: boolean; end_cursor: string };
      } = await kit(
        `/tags/${ids.get(name)}/subscribers?status=all&per_page=1000${cursor ? `&after=${encodeURIComponent(cursor)}` : ""}`,
      );
      for (const sub of page.subscribers ?? []) {
        const e = sub.email_address.trim().toLowerCase();
        emails.add(e);
        subscriberIds.set(e, sub.id);
      }
      cursor = page.pagination?.has_next_page ? page.pagination.end_cursor : null;
    } while (cursor);
    tagged.set(name, emails);
  }

  let fixedPeople = 0;
  let changes = 0;
  const failed: string[] = [];
  let unfinished = 0;
  for (const [email, state] of states) {
    if (Date.now() > deadline) {
      unfinished++;
      continue;
    }
    const want = new Set(wantedBuyerTags(state));
    const toAdd = all.filter((n) => want.has(n) && !tagged.get(n)!.has(email));
    const toRemove = all.filter((n) => !want.has(n) && tagged.get(n)!.has(email));
    if (!toAdd.length && !toRemove.length) continue;
    try {
      for (const n of toAdd) {
        await kit(`/tags/${ids.get(n)}/subscribers`, { method: "POST", body: JSON.stringify({ email_address: email }) });
      }
      for (const n of toRemove) {
        await kit(`/tags/${ids.get(n)}/subscribers/${subscriberIds.get(email)}`, { method: "DELETE" });
      }
      fixedPeople++;
      changes += toAdd.length + toRemove.length;
    } catch (err) {
      console.error("kit reconcile failed", email, err);
      failed.push(email);
    }
  }
  const strays = [...(tagged.get("buyer-active") ?? [])].filter((e) => !states.has(e)).length;
  return { checked: states.size, fixedPeople, changes, failed, unfinished, strays };
}
