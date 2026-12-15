import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Shell from "@/components/Shell";
import BreakdownFrame from "@/components/BreakdownFrame";
import FeedbackBox from "@/components/FeedbackBox";
import { hasSupabase } from "@/lib/env";
import { getViewer } from "@/lib/members";
import { createAdminClient } from "@/lib/supabase/server";
import { cartClosed, doorsOpen, joinHref, offer } from "@/lib/offer";
import { validShareKey } from "@/lib/share";
import { isLive } from "@/lib/schedule";

export const dynamic = "force-dynamic";

// Creator gift links (?k=) are private: keep them out of search engines.
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ k?: string }> }): Promise<Metadata> {
  const { k } = await searchParams;
  return k ? { robots: { index: false, follow: false } } : {};
}

// One breakdown. The report itself loads in a sandboxed iframe from /api/breakdowns/[slug].
export default async function BreakdownPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ k?: string }>;
}) {
  const { slug } = await params;
  const { k } = await searchParams;
  if (offer.retiredBreakdowns.includes(slug)) redirect(`/library/${offer.freeBreakdown.slug}`);
  const shared = validShareKey(slug, k);
  if (!hasSupabase()) notFound();
  const { data: b } = await createAdminClient()
    .from("breakdowns")
    .select("slug, title, creator_handle, published, is_free, published_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!b) notFound();

  // "Went from X to Y in Z months" line; skipped quietly if the column isn't in Supabase yet.
  const { data: extra } = await createAdminClient().from("breakdowns").select("growth").eq("slug", slug).maybeSingle();
  const growth = (extra as { growth?: string | null } | null)?.growth ?? null;

  const viewer = await getViewer();
  if (!shared && !isLive(b) && !viewer?.isAdmin) notFound();
  if (!shared && !b.is_free && !viewer?.isAdmin) {
    if (!viewer) redirect(`/login?next=${encodeURIComponent(`/library/${slug}`)}`);
    if (!viewer.hasAccess) redirect(joinHref());
  }

  // Free readers who aren't members: a slim "doors are open" bar on top and the join box right after the report.
  const pitch = b.is_free && !shared && !viewer?.hasAccess;
  const open = doorsOpen();

  return (
    <Shell viewer={viewer} wide>
      {pitch && (open || cartClosed()) && (
        <Link
          href={open ? "/creator-breakdown" : "/creator-breakdowns-waitlist"}
          className="mx-auto mb-3 flex max-w-6xl items-center justify-between gap-3 bg-forest px-6 py-3 text-chalk hover:bg-forest/90 sm:rounded-none"
        >
          <span className="text-[15px] leading-snug sm:text-base">
            {open ? (
              <><b className="text-birch">Doors are open.</b> Members get a breakdown like this every week. Closes Sun 11:59pm ET.</>
            ) : (
              <><b className="text-birch">Doors are closed.</b> Members get a breakdown like this every week. Hear first when they reopen.</>
            )}
          </span>
          <span className="label shrink-0 whitespace-nowrap border-2 border-birch bg-birch px-3 py-2 text-xs text-bedrock">{open ? "Join →" : "Waitlist →"}</span>
        </Link>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 pb-3">
        <Link href="/library" className="label text-sm text-chalk/72 hover:text-chalk">
          ← Library
        </Link>
        {b.creator_handle && (
          <a
            href={`https://www.instagram.com/${b.creator_handle}/`}
            target="_blank"
            rel="noreferrer"
            className="label text-xs text-birch"
          >
            @{b.creator_handle}
          </a>
        )}
      </div>
      {growth && (
        <p className="mx-auto max-w-6xl px-6 pb-3 font-display text-2xl leading-none text-birch sm:text-3xl">{growth}</p>
      )}
      <BreakdownFrame
        src={`/api/breakdowns/${slug}${shared ? `?k=${encodeURIComponent(k!)}` : ""}`}
        title={b.title}
        storeKey={`breakdown:${slug}`}
        endTarget={pitch ? "join-box" : b.is_free && !shared ? "after-breakdown" : undefined}
      />
      {pitch && (
        <div id="join-box" className="mx-auto max-w-6xl scroll-mt-24 px-6">
          <EndBlock />
        </div>
      )}
      {((b.is_free && !shared) || viewer?.hasAccess) && (
        <div id="after-breakdown" className="mx-auto max-w-6xl scroll-mt-24 px-6">
          <FeedbackBox slug={slug} member={!!viewer?.hasAccess} />
        </div>
      )}
    </Shell>
  );
}

// Shown under free breakdowns for people who aren't members yet. Changes with the launch dates.
function EndBlock() {
  const now = new Date();
  const teasing = now >= new Date("2026-11-28T00:00:00-05:00");
  let heading: string;
  let body: string;
  let cta: { href: string; label: string } | null;
  if (doorsOpen(now)) {
    heading = "You just read 1 breakdown. Members get one every week.";
    body =
      "A new creator decoded every week, the AI Script Button to turn it into your own Reel, and the full library. Founding price is $19.99 every 4 weeks (or $197 a year), locked in for life. Doors close Sunday, December 13 at 11:59pm ET.";
    cta = { href: "/creator-breakdown", label: "Join now" };
  } else if (cartClosed(now)) {
    heading = "Doors are closed";
    body = "Creator Breakdown is closed until the next launch. Join the waitlist and you'll be the first to know when it opens again.";
    cta = { href: "/creator-breakdowns-waitlist", label: "Join the waitlist" };
  } else {
    heading = "You're on the list";
    body =
      "Doors open Tuesday, December 8th, and members get a new breakdown like this every week." +
      (teasing ? " Watch your inbox on December 2nd for my free video series." : "");
    // Readers here are already on the list; no link to the sales page (and its price) before doors open.
    cta = null;
  }
  return (
    <section className="mt-8 border-2 border-birch bg-forest p-6 sm:p-10">
      <p className="label text-sm text-birch">Creator Breakdowns</p>
      <h2 className="font-display mt-3 text-4xl leading-none text-chalk sm:text-5xl">{heading}</h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-chalk/90">{body}</p>
      {cta && <Link
        href={cta.href}
        className="label mt-6 flex w-full items-center justify-center gap-3 border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk sm:inline-flex sm:w-auto"
      >
        {cta.label} →
      </Link>}
      {cta && doorsOpen(now) && <p className="mt-3 text-sm text-chalk/80">30-day I-Gotchu Guarantee. Don&rsquo;t like it? Full refund.</p>}
    </section>
  );
}
