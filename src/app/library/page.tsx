import Link from "next/link";
import Shell from "@/components/Shell";
import HowToUse from "@/components/HowToUse";
import { hasSupabase } from "@/lib/env";
import { getViewer } from "@/lib/members";
import { createAdminClient } from "@/lib/supabase/server";
import { DIFFICULTIES, SIZES } from "@/lib/tags";
import { foundingUpgrade, joinHref, offer } from "@/lib/offer";
import LibraryGrid from "@/components/LibraryGrid";
import { isLive } from "@/lib/schedule";
import { getSettings, pickTopRated, TOP_RATED_OPEN_TO_MEMBERS } from "@/lib/settings";
import { addMyInstagram } from "@/app/instagram-actions";

export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  title: string;
  creator_handle: string | null;
  summary: string | null;
  is_free: boolean;
  published_at: string | null;
  format?: string | null;
  difficulty?: string | null;
  size?: string | null;
  growth?: string | null;
};

// Every published breakdown. Free ones open for anyone; the rest need a membership.
// A pasted link shows as a short name ("joincreativemode.com/vote", "youtube.com link"), not the whole address.
function linkLabel(url: string) {
  try {
    const u = new URL(url.replace(/[.,!?)]+$/, ""));
    const host = u.hostname.replace(/^www\./, "");
    const path = u.pathname.replace(/\/$/, "");
    const short = host + path;
    return short.length <= 30 ? short : `${host} link`;
  } catch {
    return "link";
  }
}

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string; size?: string; level?: string; ig?: string }>;
}) {
  const { format: picked, size: pickedSize, level: pickedLevel, ig } = await searchParams;
  const viewer = await getViewer();
  let rows: Row[] = [];
  if (hasSupabase()) {
    const db = createAdminClient();
    const base = "slug, title, creator_handle, summary, is_free, published_at";
    // Newest columns first; if they haven't been added in Supabase yet, fall back step by step.
    let tagged: { data: unknown[] | null; error: unknown } = await db
      .from("breakdowns")
      .select(`${base}, format, difficulty, size, growth`)
      .eq("published", true)
      .order("published_at", { ascending: false });
    if (tagged.error) {
      tagged = await db
        .from("breakdowns")
        .select(`${base}, format, difficulty`)
        .eq("published", true)
        .order("published_at", { ascending: false });
    }
    if (!tagged.error) {
      rows = (tagged.data ?? []) as Row[];
    } else {
      // Tag columns not added yet: show the library without tags.
      const { data } = await db
        .from("breakdowns")
        .select(base)
        .eq("published", true)
        .order("published_at", { ascending: false });
      rows = (data ?? []) as Row[];
    }
  }
  // Scheduled breakdowns stay hidden until their time.
  rows = rows.filter((r) => !offer.retiredBreakdowns.includes(r.slug) && isLive({ published: true, published_at: r.published_at }));
  const formats = [...new Set(rows.map((r) => r.format).filter((f): f is string => !!f))].sort();
  const sizes = SIZES.filter((z) => rows.some((r) => r.size === z));
  const levels = DIFFICULTIES.filter((d) => rows.some((r) => r.difficulty === d));
  const shown = rows.filter(
    (r) =>
      (!picked || r.format === picked) &&
      (!pickedSize || r.size === pickedSize) &&
      (!pickedLevel || r.difficulty === pickedLevel),
  );
  // Filter links keep the other filters that are already picked. To clear the level pass "" (passing
  // undefined would fall back to the current level, which is how "All" used to do nothing).
  const href = (f?: string, z?: string, l: string | undefined = pickedLevel) => {
    const q = new URLSearchParams();
    if (f) q.set("format", f);
    if (z) q.set("size", z);
    if (l) q.set("level", l);
    const qs = q.toString();
    return qs ? `/library?${qs}` : "/library";
  };
  const chip = (active: boolean) =>
    `label border-2 px-3 py-1.5 text-xs ${
      active ? "border-birch bg-forest text-birch" : "border-oak text-chalk/80 hover:text-chalk"
    }`;

  // Monthly members get an upgrade nudge at the bottom: a year of their monthly price vs. annual today.
  const m = viewer?.member;
  const isMonthly =
    m?.plan === "monthly" && m.status != null && ["active", "trialing", "past_due"].includes(m.status);
  const monthlyPlan = offer.plans.find((p) => p.id === "monthly")!;
  const annualPlan = offer.plans.find((p) => p.id === "annual")!;
  const upgradeSavings = isMonthly
    ? 12 * (m.founding ? monthlyPlan.founding.cents : monthlyPlan.public.cents) -
      (foundingUpgrade(m.created_at) ? annualPlan.founding.cents : annualPlan.public.cents)
    : 0;

  // Members without an Instagram handle yet get a small ask (buyer tracker). If the column isn't there yet, no ask.
  let askInstagram = false;
  if (hasSupabase() && viewer?.member && viewer.hasAccess && !viewer.isAdmin) {
    const { data: igRow, error: igError } = await createAdminClient()
      .from("members")
      .select("instagram")
      .eq("email", viewer.email)
      .maybeSingle<{ instagram: string | null }>();
    askInstagram = !igError && !igRow?.instagram;
  }

  // Martin's note to members (Admin > What's new). Members only.
  const settings = await getSettings();
  const whatsNew = viewer?.hasAccess ? settings.whatsNew : { text: "", date: "" };
  // "Top rated" row (Admin > Top rated). Hidden while a filter is on, so filtered results stay a plain list.
  const filtering = !!(picked || pickedSize || pickedLevel);
  // Admin-only preview for now. Set TOP_RATED_OPEN_TO_MEMBERS to true in settings.ts to show members.
  const topRated = filtering || !(TOP_RATED_OPEN_TO_MEMBERS || viewer?.isAdmin) ? [] : pickTopRated(rows, settings.topRated);

  return (
    <Shell viewer={viewer}>
      <div className="pt-10">
        <p className="label text-sm text-birch">Library</p>
        <h1 className="font-display mt-3 text-6xl sm:text-7xl">Creator breakdowns</h1>
        {viewer?.hasAccess && <HowToUse />}
        {whatsNew.text && (
          <div className="mt-6 max-w-xl border-l-4 border-birch pl-4">
            <p className="label text-[11px] text-birch">
              What&apos;s new
              {whatsNew.date &&
                ` · ${new Date(whatsNew.date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" })}`}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-chalk/90">
              {whatsNew.text.split(/(https?:\/\/[^\s]+)/g).map((part, i) =>
                /^https?:\/\//.test(part) ? (
                  <a key={i} href={part} className="whitespace-nowrap text-birch underline underline-offset-4">
                    {linkLabel(part)}
                  </a>
                ) : (
                  part
                ),
              )}
            </p>
            <Link href="/vote#more" className="mt-2 inline-block text-sm text-chalk/65 underline underline-offset-4 hover:text-chalk">
              Tell me what you want more of
            </Link>
          </div>
        )}
        {ig === "saved" && (
          <p className="mt-4 max-w-xl border-2 border-oak px-4 py-3 text-sm text-chalk/85">
            <b className="text-birch">Got it.</b> I&apos;ll keep an eye out for your Reels.
          </p>
        )}
        {askInstagram && (
          <div className="mt-4 max-w-xl border-2 border-oak px-4 py-3 text-sm text-chalk/85">
            <p>
              <b className="text-chalk">What&apos;s your Instagram?</b> I want to see what you post with this, and cheer you on when a
              Reel takes off.
            </p>
            {ig === "bad" && <p className="mt-2 text-birch">That doesn&apos;t look like an Instagram handle. Try again, like @yourname.</p>}
            <form action={addMyInstagram} className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input type="hidden" name="back" value="/library" />
              <input
                name="instagram"
                required
                autoComplete="off"
                autoCapitalize="none"
                placeholder="@yourname"
                className="min-w-0 flex-1 border-2 border-oak bg-bedrock px-4 py-2 text-chalk outline-none focus:border-birch"
              />
              <button type="submit" className="label rounded-full border-2 border-birch px-5 py-2 text-xs text-birch hover:bg-forest">
                Save
              </button>
            </form>
          </div>
        )}
        {!viewer?.hasAccess && (
          <p className="mt-4 max-w-xl text-chalk/85">
            Free breakdowns are open to everyone.{" "}
            <Link href={joinHref()} className="text-birch underline">
              Become a member
            </Link>{" "}
            to unlock the rest.
          </p>
        )}
        {viewer && !viewer.hasAccess && (
          <div className="mt-4 max-w-xl border-2 border-oak px-4 py-3 text-sm text-chalk/85">
            <p>
              <b className="text-chalk">Already paid?</b> You&apos;re logged in as {viewer.email}, and there&apos;s no
              membership on that email. If you paid with Apple Pay, Google Pay or Link, your membership is on the email from
              your Stripe receipt (often your Apple ID or Google email). Log out and log in with that one.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <form action="/auth/signout" method="post">
                <button type="submit" className="label text-xs text-birch underline">
                  Log out
                </button>
              </form>
              <span className="text-chalk/65">
                Still stuck? Email {offer.contactEmail} with your receipt.
              </span>
            </div>
          </div>
        )}
      </div>
      {formats.length > 1 && (
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="label mr-1 text-xs text-chalk/65">Format</span>
          <Link href={href(undefined, pickedSize)} className={chip(!picked)}>
            All
          </Link>
          {formats.map((f) => (
            <Link key={f} href={href(f, pickedSize)} className={chip(picked === f)}>
              {f}
            </Link>
          ))}
        </div>
      )}
      {sizes.length > 1 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="label mr-1 text-xs text-chalk/65">Where they started</span>
          <Link href={href(picked, undefined)} className={chip(!pickedSize)}>
            All
          </Link>
          {sizes.map((z) => (
            <Link key={z} href={href(picked, z)} className={chip(pickedSize === z)}>
              {z}
            </Link>
          ))}
        </div>
      )}
      {levels.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="label mr-1 text-xs text-chalk/65">Difficulty</span>
          <Link href={href(picked, pickedSize, "")} className={chip(!pickedLevel)}>
            All
          </Link>
          {levels.map((d) => (
            <Link key={d} href={href(picked, pickedSize, d)} className={chip(pickedLevel === d)}>
              {d}
            </Link>
          ))}
        </div>
      )}
      <LibraryGrid
        rows={shown}
        topRated={topRated}
        hasAccess={!!viewer?.hasAccess}
        empty={picked || pickedSize || pickedLevel ? "No breakdowns match that yet." : "No breakdowns published yet."}
      />
      {upgradeSavings > 0 && (
        <div className="mt-16 border-2 border-birch p-6 sm:p-8">
          <p className="label text-sm text-birch">Upgrade to annual</p>
          <p className="font-display mt-3 text-4xl leading-none sm:text-5xl">Enjoying the breakdowns?</p>
          <p className="mt-4 max-w-2xl text-chalk/85">
            Gift yourself a full year of them and stay committed to improving 1% every week. You&apos;ll save{" "}
            <b className="text-birch">${(upgradeSavings / 100).toFixed(2)}</b> over the year, and you unlock the{" "}
            <b className="text-chalk">Trial Reels Playbook</b>, the system I use to 10x my best performers once one
            goes viral, plus the <b className="text-chalk">Hook Vault</b> and the <b className="text-chalk">Script
            Pack</b> to speed up the whole process.
          </p>
          <Link
            href="/account/upgrade"
            className="label mt-6 inline-block rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
          >
            See the upgrade →
          </Link>
          <p className="mt-3 text-sm text-chalk/72">You&apos;ll see the exact amount before anything is charged.</p>
        </div>
      )}
    </Shell>
  );
}
