import { DIFFICULTIES } from "@/lib/tags";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import ResourceForm from "@/components/ResourceForm";
import CopyField from "@/components/CopyField";
import { siteUrl } from "@/lib/env";
import { shareKey } from "@/lib/share";
import { hasKit, subscribeToKit, tagCounts } from "@/lib/kit";
import { requireAdmin } from "@/lib/members";
import { RESOURCE_COLS, releaseLabel, type Resource } from "@/lib/resources";
import { createAdminClient } from "@/lib/supabase/server";
import { SIZES } from "@/lib/tags";
import { offer } from "@/lib/offer";
import { easternToIso, isLive, isScheduled } from "@/lib/schedule";
import { getSettings, pickTopRated, setSetting, videoEmbedUrl } from "@/lib/settings";
import { REQUESTS_SLUG } from "@/lib/feedback";
import { deleteResource, toggleResource } from "./resources/actions";
import { markReelReview } from "./reel-reviews/actions";
import { allReviews, firstHundredEmails } from "@/lib/reel-reviews";

export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  title: string;
  creator_handle: string | null;
  summary?: string | null;
  published: boolean;
  is_free: boolean;
  published_at: string | null;
  format: string | null;
  difficulty: string | null;
  size?: string | null;
  growth?: string | null;
};

const FORMAT_SUGGESTIONS = [
  "Talking head",
  "Talking head with pictures",
  "B-roll with text",
  "Skits",
  "Timer challenge",
  "Storytime",
  "Voiceover",
  "Screen tutorial",
];

// Martin's page: upload a breakdown, publish or unpublish it, see member counts.
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ kit?: string; upload?: string; msg?: string; comp?: string; cmsg?: string; settings?: string; schedule?: string; news?: string }> }) {
  const viewer = await requireAdmin();
  const { kit, upload: uploadStatus, msg, comp: compStatus, cmsg, settings: settingsStatus, schedule: scheduleStatus, news: newsStatus } = await searchParams;
  const base = siteUrl(await headers());
  const { data: comps } = await createAdminClient()
    .from("members")
    .select("email, status, current_period_end")
    .eq("plan", "comp")
    .order("current_period_end", { ascending: false });
  // Everyone with a Stripe membership (not the free ones below), so Martin can see who bought.
  const { data: paid } = await createAdminClient()
    .from("members")
    .select("email, plan, status, founding, current_period_end, stripe_customer_id")
    .neq("plan", "comp")
    .order("current_period_end", { ascending: false });
  const testMode = (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_");
  const settings = await getSettings();
  // Annual buyers since the cart opened (for the "first 100 annual" bonus). Not shown publicly.
  const { count: annualSinceOpen } = await createAdminClient()
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("plan", "annual")
    .gte("created_at", new Date(offer.checkoutOpens).toISOString());
  const db = createAdminClient();
  const [{ data: taggedBreakdowns }, { data: sizeRows }, { count: active }, { count: total }, { count: waitlist }, { data: resources }, { data: survey }, { data: feedbackAll }] = await Promise.all([
    db
      .from("breakdowns")
      .select("slug, title, creator_handle, summary, published, is_free, published_at, format, difficulty")
      .order("created_at", { ascending: false }),
    db.from("breakdowns").select("slug, size, growth"),
    db.from("members").select("*", { count: "exact", head: true }).in("status", ["active", "trialing", "past_due"]),
    db.from("members").select("*", { count: "exact", head: true }),
    db.from("waitlist").select("*", { count: "exact", head: true }),
    db.from("resources").select(RESOURCE_COLS).order("sort", { ascending: true }).order("created_at", { ascending: true }),
    db.from("survey_responses").select("id, email, followers, answer, created_at").order("created_at", { ascending: false }).limit(400),
    db.from("breakdown_feedback").select("id, slug, rating, answer, email, created_at").order("created_at", { ascending: false }).limit(200),
  ]);
  const [{ rows: reviews, missing: reviewsMissing }, firstHundred] = await Promise.all([allReviews(), firstHundredEmails()]);
  const reviewsWaiting = reviews.filter((r) => r.status !== "done");
  const reviewsDone = reviews.filter((r) => r.status === "done");
  const feedbackMissing = !feedbackAll;
  // Member requests from the Vote page share the feedback table under their own slug.
  const requests = (feedbackAll ?? []).filter((f) => f.slug === REQUESTS_SLUG);
  const feedback = feedbackAll ? feedbackAll.filter((f) => f.slug !== REQUESTS_SLUG) : null;
  const ratingEmoji: Record<string, string> = { meh: "😕", good: "🙂", love: "🤩" };
  const [kitLaunch, kitFree, kitFormats, kitSeries, kitActive, kitAnnual, kitMonthly, kitCancelling, kitCancelled] =
    await tagCounts([
      process.env.KIT_TAG || "launch-list",
      "free-resource",
      "formats",
      "series",
      "buyer-active",
      "buyer-annual",
      "buyer-monthly",
      "buyer-cancelling",
      "buyer-cancelled",
    ]);
  const surveyMissing = !survey;
  // If the format/difficulty columns aren't added yet, still list breakdowns (without tags).
  const tagsMissing = !taggedBreakdowns;
  const breakdowns = tagsMissing
    ? (
        await db
          .from("breakdowns")
          .select("slug, title, creator_handle, published, is_free, published_at")
          .order("created_at", { ascending: false })
      ).data?.map((b) => ({ ...b, format: null, difficulty: null }))
    : taggedBreakdowns;
  // Size + growth line need two more columns; until they exist, sizeRows is null and the fields stay hidden.
  const sizeMissing = !sizeRows;
  const sizeBySlug = new Map((sizeRows ?? []).map((r) => [r.slug as string, r as { size: string | null; growth: string | null }]));

  async function upload(formData: FormData) {
    "use server";
    await requireAdmin();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const handle = String(formData.get("handle") ?? "").trim().replace(/^@/, "");
    const summary = String(formData.get("summary") ?? "").trim();
    const format = String(formData.get("format") ?? "").trim();
    const difficulty = String(formData.get("difficulty") ?? "");
    const size = String(formData.get("size") ?? "");
    const growth = String(formData.get("growth") ?? "").trim();
    if (!(file instanceof File) || file.size === 0 || !title) {
      redirect("/admin?upload=error&msg=" + encodeURIComponent("Add a title and pick the HTML file, then try again."));
    }
    const slug = (String(formData.get("slug") ?? "") || handle || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const html = stripWrapper(await file.text());
    const db = createAdminClient();
    const base = { slug, title, creator_handle: handle || null, summary: summary || null, html };
    const tags = {
      ...(format ? { format } : {}),
      ...(DIFFICULTIES.includes(difficulty) ? { difficulty } : {}),
    };
    const extra = {
      ...(SIZES.includes(size) ? { size } : {}),
      ...(growth ? { growth } : {}),
    };
    let { error } = await db.from("breakdowns").upsert({ ...base, ...tags, ...extra }, { onConflict: "slug" });
    let note = "";
    if (error && Object.keys(extra).length > 0 && /size|growth/i.test(error.message)) {
      ({ error } = await db.from("breakdowns").upsert({ ...base, ...tags }, { onConflict: "slug" }));
      if (!error) note = " The size tag and growth line weren't saved because their columns are missing (see the note above).";
    }
    if (error && Object.keys(tags).length > 0 && /format|difficulty/i.test(error.message)) {
      // The tag columns haven't been added yet: save the breakdown without tags.
      ({ error } = await db.from("breakdowns").upsert(base, { onConflict: "slug" }));
      if (!error) note = " Tags weren't saved because the format and difficulty columns are missing (see the note above).";
    }
    revalidatePath("/admin");
    revalidatePath("/library");
    if (error) redirect("/admin?upload=error&msg=" + encodeURIComponent(error.message));
    redirect("/admin?upload=ok&msg=" + encodeURIComponent(`Uploaded "${title}" to /library/${slug}.${note}`));
  }

  // Edit a breakdown's title, handle and card line in place (no re-upload). A new HTML file is optional.
  async function editBreakdown(formData: FormData) {
    "use server";
    await requireAdmin();
    const slug = String(formData.get("slug"));
    const title = String(formData.get("title") ?? "").trim();
    const handle = String(formData.get("handle") ?? "").trim().replace(/^@/, "");
    const summary = String(formData.get("summary") ?? "").trim();
    const file = formData.get("file");
    if (!slug || !title) redirect("/admin?schedule=notitle#breakdowns");
    const change: Record<string, string | null> = { title, creator_handle: handle || null, summary: summary || null };
    if (file instanceof File && file.size > 0) change.html = stripWrapper(await file.text());
    const { error } = await createAdminClient().from("breakdowns").update(change).eq("slug", slug);
    revalidatePath("/admin");
    revalidatePath("/library");
    revalidatePath(`/library/${slug}`);
    if (error) {
      console.error("editBreakdown failed", error.message);
      redirect("/admin?schedule=editerror#breakdowns");
    }
    redirect("/admin?schedule=edited#breakdowns");
  }

  async function setTags(formData: FormData) {
    "use server";
    await requireAdmin();
    const slug = String(formData.get("slug"));
    const format = String(formData.get("format") ?? "").trim();
    const difficulty = String(formData.get("difficulty") ?? "");
    const size = String(formData.get("size") ?? "");
    const growth = String(formData.get("growth") ?? "").trim();
    const tags = { format: format || null, difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : null };
    const db = createAdminClient();
    const withExtra = formData.has("size")
      ? { ...tags, size: SIZES.includes(size) ? size : null, growth: growth || null }
      : tags;
    const { error } = await db.from("breakdowns").update(withExtra).eq("slug", slug);
    if (error && withExtra !== tags) await db.from("breakdowns").update(tags).eq("slug", slug);
    revalidatePath("/admin");
    revalidatePath("/library");
  }

  // Free membership for a featured creator (or anyone): no Stripe, ends on its own date.
  async function giveComp(formData: FormData) {
    "use server";
    await requireAdmin();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const months = Math.min(Math.max(Number(formData.get("months")) || 12, 1), 60);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      redirect("/admin?comp=error&cmsg=" + encodeURIComponent("That email doesn't look right."));
    }
    const db = createAdminClient();
    const { data: existing } = await db
      .from("members")
      .select("status, stripe_subscription_id")
      .eq("email", email)
      .maybeSingle();
    if (existing?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(existing.status ?? "")) {
      redirect("/admin?comp=error&cmsg=" + encodeURIComponent(`${email} already has a paid membership.`));
    }
    const end = new Date();
    end.setMonth(end.getMonth() + months);
    const { error } = await db
      .from("members")
      .upsert(
        { email, status: "active", plan: "comp", founding: false, current_period_end: end.toISOString() },
        { onConflict: "email" },
      );
    if (error) redirect("/admin?comp=error&cmsg=" + encodeURIComponent(error.message));
    revalidatePath("/admin");
    redirect(
      "/admin?comp=ok&cmsg=" +
        encodeURIComponent(`${email} has free access until ${end.toDateString()}. They log in at /login with that email.`),
    );
  }

  async function endComp(formData: FormData) {
    "use server";
    await requireAdmin();
    const email = String(formData.get("email") ?? "");
    if (!email) return;
    await createAdminClient().from("members").update({ status: "canceled" }).eq("email", email).eq("plan", "comp");
    revalidatePath("/admin");
  }

  // Sandbox buyers (people who checked out on test keys before launch): turn the test membership into
  // a free one that ends when doors close. A real purchase later replaces it.
  async function toggleReview(formData: FormData) {
    "use server";
    await requireAdmin();
    const error = await setSetting("reel_review_bonus", formData.get("on") === "true");
    redirect("/admin?" + (error ? "settings=missing" : "settings=ok") + "#launch");
  }

  async function saveVideo(formData: FormData) {
    "use server";
    await requireAdmin();
    const link = String(formData.get("video") ?? "").trim();
    if (link && !videoEmbedUrl(link)) redirect("/admin?settings=badvideo#launch");
    const error = await setSetting("sales_video_url", link);
    redirect("/admin?" + (error ? "settings=missing" : "settings=ok") + "#launch");
  }

  async function saveSeries(formData: FormData) {
    "use server";
    await requireAdmin();
    const episodes = offer.series.map((e) => ({
      title: String(formData.get(`title${e.n}`) ?? "").trim().slice(0, 160),
      video: String(formData.get(`video${e.n}`) ?? "").trim(),
    }));
    if (episodes.some((e) => e.video && !videoEmbedUrl(e.video))) redirect("/admin?settings=badvideo#launch");
    const error = await setSetting("series_episodes", episodes);
    redirect("/admin?" + (error ? "settings=missing" : "settings=ok") + "#launch");
  }

  async function saveProof(formData: FormData) {
    "use server";
    await requireAdmin();
    const quotes = String(formData.get("quotes") ?? "")
      .split("\n")
      .map((q) => q.trim())
      .filter(Boolean)
      .slice(0, 8);
    const error = await setSetting("proof_quotes", quotes);
    redirect("/admin?" + (error ? "settings=missing" : "settings=ok") + "#launch");
  }

  // The "What's new" note members see at the top of the Library. Saving an empty box hides it.
  async function saveWhatsNew(formData: FormData) {
    "use server";
    await requireAdmin();
    const text = String(formData.get("text") ?? "").trim().slice(0, 1200);
    const error = await setSetting("whats_new", { text, date: text ? new Date().toISOString() : "" });
    redirect("/admin?" + (error ? "news=missing" : "news=ok") + "#whats-new");
  }

  // The three "Top rated" breakdowns in the Library, in the order picked (1st, 2nd, 3rd).
  async function saveTopRated(formData: FormData) {
    "use server";
    await requireAdmin();
    const slugs = ["top1", "top2", "top3"].map((k) => String(formData.get(k) ?? "")).filter(Boolean);
    const error = await setSetting("top_rated", [...new Set(slugs)]);
    redirect("/admin?" + (error ? "news=missing" : "news=top") + "#top-rated");
  }

  async function sandboxToFree(formData: FormData) {
    "use server";
    await requireAdmin();
    const email = String(formData.get("email") ?? "");
    if (!email) return;
    await createAdminClient()
      .from("members")
      .update({ plan: "comp", status: "active", current_period_end: new Date(offer.cartCloses).toISOString() })
      .eq("email", email)
      .neq("plan", "comp");
    revalidatePath("/admin");
  }

  async function removeBreakdown(formData: FormData) {
    "use server";
    await requireAdmin();
    const slug = String(formData.get("slug"));
    if (!slug) return;
    await createAdminClient().from("breakdowns").delete().eq("slug", slug);
    revalidatePath("/admin");
    revalidatePath("/library");
  }

  async function toggle(formData: FormData) {
    "use server";
    await requireAdmin();
    const slug = String(formData.get("slug"));
    const field = String(formData.get("field"));
    const value = formData.get("value") === "true";
    if (field !== "published" && field !== "is_free") return;
    const patch: Record<string, unknown> = { [field]: value };
    if (field === "published" && value) patch.published_at = new Date().toISOString();
    await createAdminClient().from("breakdowns").update(patch).eq("slug", slug);
    revalidatePath("/admin");
    revalidatePath("/library");
  }

  // Schedule a breakdown: it is marked published with a go-live time in the future, and the library and the
  // breakdown page only show it once that time has passed. No timer or cron involved.
  async function schedule(formData: FormData) {
    "use server";
    await requireAdmin();
    const slug = String(formData.get("slug"));
    const iso = easternToIso(String(formData.get("when") ?? ""));
    if (!slug || !iso) redirect("/admin?schedule=bad");
    if (new Date(iso) <= new Date()) redirect("/admin?schedule=past");
    await createAdminClient().from("breakdowns").update({ published: true, published_at: iso }).eq("slug", slug);
    revalidatePath("/admin");
    revalidatePath("/library");
    redirect("/admin?schedule=ok");
  }

  // One-off: push everyone on the waitlist table into Kit (tag launch-list + waitlist). Safe to repeat.
  async function sendWaitlistToKit() {
    "use server";
    await requireAdmin();
    const { data } = await createAdminClient().from("waitlist").select("email").order("created_at");
    let ok = 0;
    let failed = 0;
    for (const row of data ?? []) {
      try {
        await subscribeToKit(row.email, ["waitlist"]);
        ok++;
      } catch (err) {
        failed++;
        console.error("kit sync failed", row.email, err);
      }
    }
    redirect(`/admin?kit=${ok}-${failed}`);
  }

  return (
    <Shell viewer={viewer}>
      <div className="pt-10">
        <p className="label text-sm text-birch">Admin</p>
        <h1 className="font-display mt-3 text-6xl sm:text-7xl">Dashboard</h1>
        <a href="/admin/instagram" className="label mt-4 inline-block rounded-full border-2 border-birch px-4 py-2 text-xs text-birch hover:bg-forest">
          🔥 Buyer tracker: who&apos;s popping off →
        </a>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat value={active ?? 0} label="active members" />
        <Stat value={total ?? 0} label="people who ever bought" />
        <Stat value={(breakdowns ?? []).filter((b) => isLive(b)).length} label="breakdowns live" />
        <Stat value={kitActive ?? 0} label="active buyers in Kit (tag buyer-active: email these for member news)" />
        <Stat value={kitAnnual ?? 0} label="annual buyers (Kit tag buyer-annual)" />
        <Stat value={kitMonthly ?? 0} label="monthly buyers (Kit tag buyer-monthly)" />
        <Stat value={kitCancelling ?? 0} label="turned off renewal, still have access (Kit tag buyer-cancelling)" />
        <Stat value={kitCancelled ?? 0} label="membership ended (Kit tag buyer-cancelled)" />
        <Stat value={kitLaunch ?? "?"} label="on the launch list in Kit (every free sign-up)" />
        <Stat value={kitFree ?? "?"} label="free breakdown sign-ups (Kit tag free-resource)" />
        <Stat value={kitFormats ?? "?"} label="formats sign-ups (Kit tag formats)" />
        <Stat value={kitSeries ?? "?"} label="series sign-ups from GROW (Kit tag series)" />
        <Stat value={waitlist ?? 0} label="waitlist page sign-ups (site table, not the free resources)" />
        <Stat value={(survey ?? []).length} label="survey answers" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-5">
        <a href="/admin/waitlist" className="label text-xs text-birch hover:text-chalk">
          Download waitlist (CSV)
        </a>
        <a href="/admin/survey" className="label text-xs text-birch hover:text-chalk">
          Download survey answers (CSV)
        </a>
        {hasKit() && (
          <form action={sendWaitlistToKit}>
            <button type="submit" className="label text-xs text-birch hover:text-chalk">
              Send waitlist to Kit
            </button>
          </form>
        )}
        {kit && (
          <p className="label text-xs text-chalk/60">
            Sent to Kit: {kit.split("-")[0]} added{Number(kit.split("-")[1]) > 0 ? `, ${kit.split("-")[1]} failed` : ""}
          </p>
        )}
      </div>

      {tagsMissing && (
        <p className="mt-6 border-2 border-oak p-4 text-sm text-chalk/80">
          Format and difficulty tags need two new columns. Run the last two lines of supabase/schema.sql in the
          Supabase SQL editor, then refresh.
        </p>
      )}
      {sizeMissing && (
        <p className="mt-6 border-2 border-oak p-4 text-sm text-chalk/80">
          The &ldquo;where they started&rdquo; tag and the growth line need two new columns. Run the last two lines of
          supabase/schema.sql in the Supabase SQL editor, then refresh.
        </p>
      )}
      <datalist id="formats">
        {FORMAT_SUGGESTIONS.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <p className="label mt-12 text-xs text-chalk/50">Click a section to open it</p>

      <Section title="Upload a breakdown" open={!!uploadStatus}>
        {uploadStatus && (
          <p
            className={`mt-4 max-w-2xl border-2 p-4 text-sm ${uploadStatus === "ok" ? "border-birch text-birch" : "border-oak text-chalk"}`}
          >
            {uploadStatus === "ok" ? "Done. " : "Upload failed. "}
            {msg}
          </p>
        )}
        <form action={upload} className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
          <Field name="title" label="Title" placeholder="Lana Isa Breakdown" required />
          <Field name="handle" label="Creator handle" placeholder="lanaisaa" />
          <Field name="slug" label="URL slug (optional)" placeholder="lanaisaa" />
          <Field name="summary" label="One-line summary" placeholder="The one-sentence hook behind 72% of her views" />
          <label className="label text-xs text-chalk/60">
            Main format
            <input name="format" list="formats" placeholder="Talking head" className={inputCls} />
          </label>
          <label className="label text-xs text-chalk/60">
            Difficulty
            <select name="difficulty" defaultValue="" className={inputCls}>
              <option value="">Not set</option>
              {DIFFICULTIES.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="label text-xs text-chalk/60">
            Where they started
            <select name="size" defaultValue="" className={inputCls}>
              <option value="">Not set</option>
              {SIZES.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </label>
          <Field name="growth" label="Growth line" placeholder="Went from 0 to 253K in 68 posts" />
          <label className="label text-xs text-chalk/60 sm:col-span-2">
            Report HTML file
            <input
              type="file"
              name="file"
              accept=".html,text/html"
              required
              className="mt-2 block w-full text-sm text-chalk/80 file:mr-4 file:border-2 file:border-oak file:bg-bedrock file:px-4 file:py-2 file:text-chalk"
            />
          </label>
          <button
            type="submit"
            className="label rounded-full border-2 border-chalk px-6 py-4 text-sm text-chalk hover:bg-chalk hover:text-bedrock sm:col-span-2"
          >
            Upload as draft
          </button>
        </form>
      </Section>

      <Section id="breakdowns" title="Breakdowns" count={(breakdowns ?? []).length} open={!!scheduleStatus}>
        {scheduleStatus && (
          <p className="mt-4 text-sm text-birch">
            {scheduleStatus === "edited"
              ? "Saved. The new details are live."
              : scheduleStatus === "notitle"
                ? "A breakdown needs a title. Nothing was changed."
                : scheduleStatus === "editerror"
                  ? "Couldn't save that. Nothing was changed, try again."
                  : scheduleStatus === "ok"
              ? "Scheduled. It goes live by itself at that time, you don't need to be here."
              : scheduleStatus === "past"
                ? "That time has already passed. Pick a later time, or press Publish now."
                : "Pick a date and time first."}
          </p>
        )}
        <p className="mt-4 text-sm text-chalk/60">
          To schedule: upload the breakdown as a draft, pick a date and time (Eastern), press Schedule. It appears in
          the library at that moment. Publish now puts it up right away.
        </p>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {((breakdowns ?? []) as Row[]).map((b) => (
            <li key={b.slug} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link href={`/library/${b.slug}`} className="font-display text-3xl hover:text-birch">
                  {b.title}
                </Link>
                <p className="label mt-1 text-xs text-chalk/50">
                  /library/{b.slug}
                  {b.creator_handle ? ` · @${b.creator_handle}` : ""}
                  {isScheduled(b) ? " · scheduled" : b.published ? " · live" : " · draft"}
                  {b.is_free ? " · free" : ""}
                  {b.format ? ` · ${b.format}` : " · no format"}
                  {b.difficulty ? ` · ${b.difficulty}` : ""}
                  {sizeBySlug.get(b.slug)?.size ? ` · ${sizeBySlug.get(b.slug)!.size}` : ""}
                </p>
                <div className="mt-2">
                  <p className="label mb-1 text-xs text-chalk/50">Creator gift link (free view, works even as a draft)</p>
                  <CopyField value={`${base}/library/${b.slug}?k=${shareKey(b.slug)}`} />
                </div>
                {isScheduled(b) && (
                  <p className="mt-2 border-2 border-birch px-3 py-2 text-sm text-birch">
                    Goes live by itself on {releaseLabel(b.published_at)} ET. Members can&apos;t see it until then.
                  </p>
                )}
                {(!b.published || isScheduled(b)) && (
                  <form action={schedule} className="mt-2 flex flex-wrap items-center gap-2">
                    <input type="hidden" name="slug" value={b.slug} />
                    <label className="label text-xs text-chalk/50" htmlFor={`when-${b.slug}`}>
                      Go live at (Eastern time)
                    </label>
                    <input
                      id={`when-${b.slug}`}
                      type="datetime-local"
                      name="when"
                      required
                      defaultValue={isScheduled(b) ? toLocalInput(b.published_at) : ""}
                      className="border-2 border-oak bg-bedrock px-2 py-1 text-sm text-chalk outline-none focus:border-birch"
                    />
                    <button type="submit" className="label border-2 border-birch px-3 py-1 text-xs text-birch hover:bg-forest">
                      {isScheduled(b) ? "Change time" : "Schedule"}
                    </button>
                  </form>
                )}
                <details className="mt-2">
                  <summary className="label inline-block cursor-pointer list-none border-2 border-oak px-3 py-1 text-xs text-chalk hover:border-birch [&::-webkit-details-marker]:hidden">
                    Edit title and details
                  </summary>
                  <form action={editBreakdown} className="mt-3 flex max-w-xl flex-col gap-3 border-l-4 border-birch pl-4">
                    <input type="hidden" name="slug" value={b.slug} />
                    <label className="label text-xs text-chalk/50" htmlFor={`title-${b.slug}`}>
                      Title
                    </label>
                    <input
                      id={`title-${b.slug}`}
                      name="title"
                      required
                      defaultValue={b.title}
                      className="border-2 border-oak bg-bedrock px-3 py-2 text-chalk outline-none focus:border-birch"
                    />
                    <label className="label text-xs text-chalk/50" htmlFor={`handle-${b.slug}`}>
                      Instagram handle
                    </label>
                    <input
                      id={`handle-${b.slug}`}
                      name="handle"
                      defaultValue={b.creator_handle ?? ""}
                      placeholder="@creator"
                      autoCapitalize="none"
                      className="border-2 border-oak bg-bedrock px-3 py-2 text-chalk outline-none focus:border-birch"
                    />
                    <label className="label text-xs text-chalk/50" htmlFor={`summary-${b.slug}`}>
                      One-line summary (shown on the library card)
                    </label>
                    <textarea
                      id={`summary-${b.slug}`}
                      name="summary"
                      rows={2}
                      defaultValue={b.summary ?? ""}
                      className="border-2 border-oak bg-bedrock px-3 py-2 text-chalk outline-none focus:border-birch"
                    />
                    <label className="label text-xs text-chalk/50" htmlFor={`file-${b.slug}`}>
                      Replace the breakdown file (optional, leave empty to keep the current one)
                    </label>
                    <input id={`file-${b.slug}`} type="file" name="file" accept=".html,text/html" className="text-sm text-chalk/80" />
                    <p className="text-sm text-chalk/60">The link (/library/{b.slug}) stays the same.</p>
                    <button type="submit" className="label self-start border-2 border-birch px-4 py-2 text-xs text-birch hover:bg-forest">
                      Save changes
                    </button>
                  </form>
                </details>
                <form action={setTags} className="mt-2 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="slug" value={b.slug} />
                  <input
                    name="format"
                    list="formats"
                    defaultValue={b.format ?? ""}
                    placeholder="Main format"
                    className="border-2 border-oak bg-bedrock px-2 py-1 text-sm text-chalk outline-none focus:border-birch"
                  />
                  <select
                    name="difficulty"
                    defaultValue={b.difficulty ?? ""}
                    className="border-2 border-oak bg-bedrock px-2 py-1 text-sm text-chalk outline-none focus:border-birch"
                  >
                    <option value="">Difficulty</option>
                    {DIFFICULTIES.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                  {!sizeMissing && (
                    <>
                      <select
                        name="size"
                        defaultValue={sizeBySlug.get(b.slug)?.size ?? ""}
                        className="border-2 border-oak bg-bedrock px-2 py-1 text-sm text-chalk outline-none focus:border-birch"
                      >
                        <option value="">Where they started</option>
                        {SIZES.map((z) => (
                          <option key={z}>{z}</option>
                        ))}
                      </select>
                      <input
                        name="growth"
                        defaultValue={sizeBySlug.get(b.slug)?.growth ?? ""}
                        placeholder="Went from 0 to 253K in 68 posts"
                        className="w-72 max-w-full border-2 border-oak bg-bedrock px-2 py-1 text-sm text-chalk outline-none focus:border-birch"
                      />
                    </>
                  )}
                  <button type="submit" className="label border-2 border-oak px-3 py-1 text-xs text-chalk hover:border-birch">
                    Save tags
                  </button>
                </form>
              </div>
              <div className="flex gap-2">
                <Toggle action={toggle} slug={b.slug} field="published" value={!b.published}>
                  {isScheduled(b) ? "Cancel schedule" : b.published ? "Unpublish" : "Publish now"}
                </Toggle>
                <Toggle action={toggle} slug={b.slug} field="is_free" value={!b.is_free}>
                  {b.is_free ? "Make members-only" : "Make free"}
                </Toggle>
                <details className="relative">
                  <summary className="label cursor-pointer list-none border-2 border-oak px-3 py-2 text-xs text-chalk/70 hover:border-birch">
                    Delete
                  </summary>
                  <form action={removeBreakdown} className="absolute right-0 z-10 mt-2 w-56 border-2 border-oak bg-bedrock p-3">
                    <input type="hidden" name="slug" value={b.slug} />
                    <p className="text-sm text-chalk/80">Delete this breakdown for good? You can upload it again later.</p>
                    <button type="submit" className="label mt-3 w-full border-2 border-birch bg-forest px-3 py-2 text-xs text-birch hover:text-chalk">
                      Yes, delete it
                    </button>
                  </form>
                </details>
              </div>
            </li>
          ))}
          {(breakdowns ?? []).length === 0 && <li className="py-4 text-chalk/60">Nothing uploaded yet.</li>}
        </ul>
      </Section>

      <Section id="whats-new" title="What's new (note to members)" open={!!newsStatus && newsStatus !== "top"}>
        <p className="mt-2 text-sm text-chalk/70">
          Shows in a box at the top of the Library for members, with today&apos;s date. Use it for things like &quot;New
          breakdown is up&quot; or &quot;Next one drops Sunday&quot;. Links you paste become clickable. Save it empty to hide the box.
        </p>
        {newsStatus === "ok" && <p className="mt-3 text-birch">Saved.</p>}
        {newsStatus === "missing" && (
          <p className="mt-3 text-red-300">Couldn&apos;t save. The site_settings table is missing in Supabase.</p>
        )}
        <form action={saveWhatsNew} className="mt-3">
          <textarea
            name="text"
            rows={4}
            maxLength={1200}
            defaultValue={settings.whatsNew.text}
            placeholder="New breakdown is up: ..."
            className="w-full border-2 border-oak bg-bedrock p-3 text-sm text-chalk"
          />
          <button className="label mt-2 border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">Save note</button>
        </form>
      </Section>

      <Section id="top-rated" title="Top rated (Library)" open={newsStatus === "top"}>
        <p className="mt-2 text-sm text-chalk/70">
          The three breakdowns shown as &quot;Top rated&quot; in the Library, right under the newest one. Pick &quot;None&quot; on all three to hide the row.
        </p>
        {newsStatus === "top" && <p className="mt-3 text-birch">Saved.</p>}
        <form action={saveTopRated} className="mt-3 grid gap-3 sm:max-w-md">
          {[0, 1, 2].map((n) => (
            <label key={n} className="label text-xs text-chalk/72">
              {["First", "Second", "Third"][n]}
              <select
                name={`top${n + 1}`}
                defaultValue={pickTopRated(((breakdowns ?? []) as Row[]).filter((b) => isLive(b)), settings.topRated)[n]?.slug ?? ""}
                className="mt-1 block w-full border-2 border-oak bg-bedrock p-2 font-sans text-sm normal-case tracking-normal text-chalk"
              >
                <option value="">None</option>
                {((breakdowns ?? []) as Row[])
                  .filter((b) => isLive(b))
                  .map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.creator_handle ? `@${b.creator_handle} · ` : ""}
                      {b.title}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          <button className="label mt-1 w-fit border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">Save top rated</button>
        </form>
      </Section>

      <Section id="launch" title="Launch switches (sales page)" open={!!settingsStatus}>
        {settingsStatus === "missing" && (
          <p className="mt-3 border-2 border-oak p-3 text-sm text-chalk/80">
            Couldn&apos;t save: the site_settings table isn&apos;t in Supabase yet. Run the site_settings part of
            supabase/schema.sql in the Supabase SQL editor, then try again.
          </p>
        )}
        {settingsStatus === "badvideo" && (
          <p className="mt-3 text-sm text-birch">That link isn&apos;t a YouTube or Vimeo video. Copy the link from the video page and try again.</p>
        )}
        {settingsStatus === "ok" && <p className="mt-3 text-sm text-birch">Saved. The sales page updates right away.</p>}
        <div className="mt-4 grid gap-6 border-y-2 border-oak py-5 sm:grid-cols-2">
          <div>
            <p className="font-display text-3xl">First 100 annual: Reel review</p>
            <p className="mt-2 text-sm text-chalk/70">
              Shows &ldquo;First 100 annual members get a Reel reviewed by me, delivered before January 1, 2027&rdquo; on the sales page and Stripe checkout. Turn it off
              once 100 are claimed and the copy disappears everywhere.
            </p>
            <p className="label mt-3 text-sm text-birch">
              {settings.reelReviewBonus ? "On" : "Off"} · {annualSinceOpen ?? 0} annual buyers since doors opened
            </p>
            <form action={toggleReview} className="mt-3">
              <input type="hidden" name="on" value={settings.reelReviewBonus ? "false" : "true"} />
              <button className="label border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">
                {settings.reelReviewBonus ? "Turn off" : "Turn on"}
              </button>
            </form>
          </div>
          <form action={saveVideo} className="sm:col-span-2">
            <p className="font-display text-3xl">Sales video</p>
            <p className="mt-2 text-sm text-chalk/70">
              Paste a YouTube (public or unlisted) or Vimeo link. It plays under the headline on the sales page. Leave empty to hide it.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                name="video"
                defaultValue={settings.salesVideoUrl}
                placeholder="https://youtu.be/..."
                className="min-w-0 flex-1 border-2 border-oak bg-bedrock p-3 text-sm text-chalk"
              />
              <button className="label border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">Save video</button>
            </div>
          </form>
          <form action={saveSeries} className="sm:col-span-2">
            <p className="font-display text-3xl">Free series (/series)</p>
            <p className="mt-2 text-sm text-chalk/70">
              The page people get from the GROW keyword. Each episode appears on its date (Dec 2, 4, 6) and stays. Paste the
              YouTube link on release day; until then the card says the video is on its way. Leave a title empty to use
              the built-in one. To see the page as it will look on another day, open /series?at=2026-12-04.
            </p>
            {offer.series.map((e, i) => (
              <div key={e.n} className="mt-3 flex flex-wrap gap-2">
                <span className="label w-full text-sm text-birch">
                  Episode {e.n} · {e.drops}
                </span>
                <input
                  name={`title${e.n}`}
                  defaultValue={settings.seriesEpisodes[i]?.title ?? ""}
                  placeholder={e.title}
                  className="min-w-0 flex-[2_1_280px] border-2 border-oak bg-bedrock p-3 text-sm text-chalk"
                />
                <input
                  name={`video${e.n}`}
                  defaultValue={settings.seriesEpisodes[i]?.video ?? ""}
                  placeholder="https://youtu.be/..."
                  className="min-w-0 flex-[1_1_220px] border-2 border-oak bg-bedrock p-3 text-sm text-chalk"
                />
              </div>
            ))}
            <button className="label mt-3 border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">Save series</button>
          </form>
          <form action={saveProof}>
            <p className="font-display text-3xl">Proof next to the guarantee</p>
            <p className="mt-2 text-sm text-chalk/70">
              One quote per line, from readers of the free breakdown (no names). Up to 8. Leave empty to hide it.
            </p>
            <textarea
              name="quotes"
              rows={6}
              defaultValue={settings.proofQuotes.join("\n")}
              className="mt-3 w-full border-2 border-oak bg-bedrock p-3 text-sm text-chalk"
            />
            <button className="label mt-2 border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">Save quotes</button>
          </form>
        </div>
      </Section>

      <Section title="Paid members (from Stripe)" count={(paid ?? []).length}>
        <p className="mt-2 max-w-2xl text-sm text-chalk/60">
          Everyone who has gone through checkout. Status comes from Stripe. Kit buyer tags update on their own
          with every purchase, upgrade and cancel. If Kit was ever down, this re-checks everyone and fixes only
          what&apos;s off (safe to press any time; Kit counts above refresh within a minute).
          {testMode
            ? " The site is on Stripe test keys, so these are sandbox purchases: no real money moved. \"Free until doors close\" turns one into a free membership that ends Dec 13 at 11:59pm ET; buying for real replaces it."
            : ""}
        </p>
        {hasKit() && (
          <form action="/api/admin/kit-buyers" method="post" className="mt-3">
            <button className="label border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">
              Fix buyer tags in Kit
            </button>
          </form>
        )}
        <form action="/api/admin/welcome-backfill" method="post" className="mt-3">
          <button className="label border-2 border-birch px-4 py-2 text-sm text-birch hover:bg-forest">
            Send missed welcome emails
          </button>
        </form>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {(paid ?? []).map((m) => (
            <li key={m.email} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
              <span>{m.email}</span>
              <span className="flex flex-wrap items-center gap-3">
              {testMode && (
                <form action={sandboxToFree}>
                  <input type="hidden" name="email" value={m.email} />
                  <button className="label border-2 border-oak px-3 py-1.5 text-xs text-chalk/80 hover:text-chalk">
                    Free until doors close
                  </button>
                </form>
              )}
              <span className="label text-xs text-chalk/60">
                {m.plan ?? "no plan"} · {m.status ?? "no status"}
                {m.founding ? " · founding" : ""}
                {m.current_period_end
                  ? ` · until ${new Date(m.current_period_end).toLocaleDateString("en-US", { dateStyle: "medium" })}`
                  : ""}
              </span>
              </span>
            </li>
          ))}
          {(paid ?? []).length === 0 && <li className="py-3 text-chalk/60">Nobody yet.</li>}
        </ul>
      </Section>

      <Section title="Give a free membership" count={(comps ?? []).length} open={!!compStatus}>
        <p className="mt-2 max-w-2xl text-sm text-chalk/70">
          For featured creators or anyone you want to gift. They get full member access with no payment, and it
          ends on its own after the months you pick.
        </p>
        {compStatus && (
          <p className={`mt-4 max-w-2xl border-2 p-4 text-sm ${compStatus === "ok" ? "border-birch text-birch" : "border-oak text-chalk"}`}>
            {compStatus === "ok" ? "Done. " : "Didn't work. "}
            {cmsg}
          </p>
        )}
        <form action={giveComp} className="mt-4 flex max-w-2xl flex-wrap items-end gap-3">
          <label className="label flex-1 text-xs text-chalk/60">
            Email
            <input name="email" type="email" required placeholder="creator@email.com" className={inputCls} />
          </label>
          <label className="label w-28 text-xs text-chalk/60">
            Months
            <input name="months" type="number" min={1} max={60} defaultValue={12} className={inputCls} />
          </label>
          <button type="submit" className="label border-2 border-birch bg-forest px-4 py-3 text-xs text-birch hover:text-chalk">
            Give free access
          </button>
        </form>
        {(comps ?? []).length > 0 && (
          <ul className="mt-4 max-w-2xl divide-y-2 divide-oak border-y-2 border-oak text-sm">
            {(comps ?? []).map((c) => {
              const live = c.status === "active" && c.current_period_end && new Date(c.current_period_end) > new Date();
              return (
                <li key={c.email} className="flex items-center justify-between gap-3 py-2">
                  <span>
                    {c.email}
                    <span className="text-chalk/50">
                      {live ? ` · until ${new Date(c.current_period_end!).toDateString()}` : " · ended"}
                    </span>
                  </span>
                  {live && (
                    <form action={endComp}>
                      <input type="hidden" name="email" value={c.email} />
                      <button type="submit" className="label border-2 border-oak px-3 py-1 text-xs text-chalk/70 hover:border-birch">
                        End now
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section id="requests" title="What members want more of" count={requests.length}>
        <p className="mt-2 text-sm text-chalk/60">From the box on the Vote page. Only you see this. Newest first.</p>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {requests.map((f) => (
            <li key={f.id} className="py-4">
              <p className="whitespace-pre-wrap text-chalk/85">{f.answer ?? ""}</p>
              <p className="label mt-2 text-xs text-chalk/50">
                {f.email ?? "no email"} · {new Date(f.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}
              </p>
            </li>
          ))}
          {requests.length === 0 && <li className="py-4 text-chalk/60">Nothing yet.</li>}
        </ul>
      </Section>

      <Section title="Breakdown feedback (private)" count={(feedback ?? []).length}>
        <p className="mt-2 text-sm text-chalk/60">
          From the box under every breakdown (members) and under free breakdowns. Only you see this.{" "}
          {(["love", "good", "meh"] as const).map((k) => `${ratingEmoji[k]} ${(feedback ?? []).filter((f) => f.rating === k).length}`).join("  ·  ")}{" "}
          ·{" "}
          <a href="/admin/feedback" className="text-birch underline">
            Download CSV
          </a>
        </p>
        {(feedback ?? []).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {[...new Set((feedback ?? []).map((f) => f.slug))].map((sl) => {
              const rows = (feedback ?? []).filter((f) => f.slug === sl);
              return (
                <span key={sl} className="border-2 border-oak px-3 py-1.5 text-sm text-chalk/85">
                  <b className="text-chalk">{sl}</b>{" "}
                  {(["love", "good", "meh"] as const).map((k) => `${ratingEmoji[k]} ${rows.filter((f) => f.rating === k).length}`).join(" ")}
                </span>
              );
            })}
          </div>
        )}
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {(feedback ?? []).map((f) => (
            <li key={f.id} className="py-4">
              <p className="text-chalk/85">
                <span className="mr-2 text-xl">{f.rating ? ratingEmoji[f.rating] ?? "" : ""}</span>
                <span className="whitespace-pre-wrap">{f.answer ?? ""}</span>
              </p>
              <p className="label mt-2 text-xs text-chalk/50">
                {f.slug} · {f.email ?? "no email"} · {new Date(f.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}
              </p>
            </li>
          ))}
          {feedbackMissing && (
            <li className="py-4 text-red-300">
              The feedback table is missing in Supabase, so answers can&apos;t be saved yet. Run the breakdown_feedback
              block at the end of supabase/schema.sql in the Supabase SQL editor.
            </li>
          )}
          {!feedbackMissing && (feedback ?? []).length === 0 && <li className="py-4 text-chalk/60">No feedback yet.</li>}
        </ul>
      </Section>

      <Section title="Survey answers" count={(survey ?? []).length}>
        <p className="mt-2 text-sm text-chalk/60">
          Link for emails: https://www.joincreativemode.com/survey?email=&#123;&#123; subscriber.email_address &#125;&#125;
        </p>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {(survey ?? []).map((r) => (
            <li key={r.id} className="py-4">
              <p className="whitespace-pre-wrap text-chalk/85">{r.answer}</p>
              <p className="label mt-2 text-xs text-chalk/50">
                {r.email ?? "no email"}
                {r.followers ? ` · ${r.followers}` : ""}
                {" · "}
                {new Date(r.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}
              </p>
            </li>
          ))}
          {surveyMissing && (
            <li className="py-4 text-red-300">
              The survey table is missing in Supabase, so answers can&apos;t be saved. Run the survey SQL block in Supabase.
            </li>
          )}
          {!surveyMissing && (survey ?? []).length === 0 && <li className="py-4 text-chalk/60">No answers yet.</li>}
        </ul>
      </Section>

      <Section id="votes" title="Creator votes">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <a href="/admin/votes" className="label text-xs text-birch hover:text-chalk">
            See this month&apos;s votes →
          </a>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-chalk/60">
          Members vote once a month at /vote for the creator they want broken down next. Only you see the counts.
        </p>
      </Section>

      <Section id="reel-reviews" title="Reel reviews" count={reviewsWaiting.length} countLabel="waiting">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <a href="/admin/reel-reviews" className="label text-xs text-birch hover:text-chalk">
            Download reel reviews (CSV)
          </a>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-chalk/60">
          {reviewsWaiting.length} waiting · {reviewsDone.length} done. Annual members send these from /reel-review. Oldest
          first. &ldquo;Not in first 100&rdquo; means they joined after the first 100 annual members, so it&apos;s your call.
        </p>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {reviewsMissing && (
            <li className="py-4 text-sm text-red-300">
              The reel_reviews table is missing in Supabase. Run the Reel reviews SQL block in Supabase.
            </li>
          )}
          {[...reviewsWaiting, ...reviewsDone].map((r) => (
            <li key={r.id} className={`flex flex-wrap items-start justify-between gap-4 py-4 ${r.status === "done" ? "opacity-50" : ""}`}>
              <div className="min-w-0">
                <a href={r.reel_url} target="_blank" rel="noreferrer" className="break-all text-chalk underline-offset-4 hover:underline">
                  {r.reel_url}
                </a>
                {r.question && <p className="mt-1 whitespace-pre-wrap text-chalk/80">&ldquo;{r.question}&rdquo;</p>}
                <p className="mt-1 text-xs text-chalk/50">
                  {r.email} · {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  {!firstHundred.has(r.email) && <span className="ml-2 text-birch">Not in first 100</span>}
                </p>
              </div>
              <form action={markReelReview}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="done" value={r.status === "done" ? "false" : "true"} />
                <button type="submit" className="label rounded-full border-2 border-oak px-4 py-2 text-xs text-chalk hover:border-birch">
                  {r.status === "done" ? "Done ✓ (undo)" : "Mark done"}
                </button>
              </form>
            </li>
          ))}
          {!reviewsMissing && reviews.length === 0 && <li className="py-4 text-chalk/60">No Reels sent yet.</li>}
        </ul>
      </Section>

      <Section title="Add a resource">
        <p className="mt-2 max-w-2xl text-sm text-chalk/60">
          Training videos: paste a YouTube (unlisted), Vimeo or Loom link. PDFs and zips: upload the file. Playbooks
          and checklists made as an .html page: upload the .html and it opens right on the site (with the video above it
          if you add a link too). Members only ever get short-lived links, so files stay private.
        </p>
        <div className="mt-4">
          <ResourceForm />
        </div>
      </Section>

      <Section title="Resources" count={(resources ?? []).length}>
        <ul className="mt-4 divide-y-2 divide-oak border-y-2 border-oak">
          {((resources ?? []) as Resource[]).map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link href={`/resources/${r.slug}`} className="font-display text-3xl hover:text-birch">
                    {r.title}
                  </Link>
                  <p className="label mt-1 text-xs text-chalk/50">
                    /resources/{r.slug}
                    {r.published ? " · live" : " · draft"}
                    {r.annual_only ? " · annual only" : " · all members"}
                    {r.available_at ? ` · from ${releaseLabel(r.available_at)} ET` : ""}
                    {r.storage_path ? " · file" : ""}
                    {r.link ? ` · ${r.link.split(/\n/).filter((l) => l.trim()).length} link(s)` : ""}
                    {r.cover_path ? " · cover" : " · no cover"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Toggle action={toggleResource} id={r.id} field="published" value={!r.published}>
                    {r.published ? "Unpublish" : "Publish"}
                  </Toggle>
                  <Toggle action={toggleResource} id={r.id} field="annual_only" value={!r.annual_only}>
                    {r.annual_only ? "Open to all members" : "Make annual-only"}
                  </Toggle>
                </div>
              </div>
              <details className="mt-3">
                <summary className="label cursor-pointer text-xs text-chalk/60 hover:text-chalk">Edit</summary>
                <div className="mt-4">
                  <ResourceForm
                    existing={{
                      id: r.id,
                      title: r.title,
                      slug: r.slug,
                      blurb: r.blurb ?? "",
                      link: r.link ?? "",
                      annual_only: r.annual_only,
                      sort: r.sort,
                      available_local: toLocalInput(r.available_at),
                    }}
                  />
                  <form action={deleteResource} className="mt-4">
                    <input type="hidden" name="id" value={r.id} />
                    <button type="submit" className="label text-xs text-red-300 hover:text-red-200">
                      Delete this resource and its files
                    </button>
                  </form>
                </div>
              </details>
            </li>
          ))}
          {(resources ?? []).length === 0 && <li className="py-4 text-chalk/60">No resources yet.</li>}
        </ul>
      </Section>
    </Shell>
  );
}

// Reports exported from the artifact tool start with a wrapper line; keep only the page.
function stripWrapper(html: string) {
  const i = html.search(/<(title|style|meta|link|div|section|main|header)[\s>]/i);
  return i > 0 && !/<!doctype|<html/i.test(html.slice(0, i)) ? html.slice(i) : html;
}

// ISO -> "2026-12-11T09:00" in Eastern time, for the datetime-local box.
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

const inputCls =
  "mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-2 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch";

// Each admin area folds into a dropdown so the page isn't one long list. Native <details>, no JS.
function Section({
  id,
  title,
  count,
  countLabel,
  open,
  children,
}: {
  id?: string;
  title: string;
  count?: number;
  countLabel?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details id={id} open={open} className="group mt-4 scroll-mt-24 border-2 border-oak open:border-birch">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-forest/40 [&::-webkit-details-marker]:hidden">
        <span className="label text-sm">{title}</span>
        <span className="flex items-center gap-4">
          {count !== undefined && (
            <span className="label text-xs text-chalk/60">
              {count}
              {countLabel ? ` ${countLabel}` : ""}
            </span>
          )}
          <span aria-hidden="true" className="text-birch transition-transform group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="border-t-2 border-oak px-5 pb-6 pt-2">{children}</div>
    </details>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="bg-forest p-6">
      <p className="font-display text-6xl leading-none text-birch">{value}</p>
      <p className="mt-2 text-sm text-chalk/80">{label}</p>
    </div>
  );
}

function Field(props: { name: string; label: string; placeholder?: string; required?: boolean }) {
  return (
    <label className="label text-xs text-chalk/60">
      {props.label}
      <input
        name={props.name}
        placeholder={props.placeholder}
        required={props.required}
        className="mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-2 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch"
      />
    </label>
  );
}

function Toggle({
  action,
  slug,
  id,
  field,
  value,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  slug?: string;
  id?: string;
  field: string;
  value: boolean;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      {slug && <input type="hidden" name="slug" value={slug} />}
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(value)} />
      <button type="submit" className="label border-2 border-oak px-3 py-2 text-xs text-chalk hover:border-birch">
        {children}
      </button>
    </form>
  );
}
