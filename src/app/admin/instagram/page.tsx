import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { requireAdmin } from "@/lib/members";
import { POP, checkEveryDays, hasScrapeCreators, runDailyCheck, saveInstagram, trackerRows, type TrackerRow } from "@/lib/instagram";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ACTIVE = ["active", "trialing", "past_due"];
const fmt = (n: number | null | undefined) => (n == null ? "–" : n.toLocaleString("en-US"));
const short = (n: number | null | undefined) =>
  n == null ? "–" : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n);
const day = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" }) : "–";

// Martin's buyer tracker: every buyer's Instagram, checked daily, popping-off members on top.
export default async function InstagramTrackerPage({ searchParams }: { searchParams: Promise<{ ran?: string; saved?: string }> }) {
  const viewer = await requireAdmin();
  const { ran, saved } = await searchParams;
  const { rows, missing } = await trackerRows();
  const active = rows.filter((r) => ACTIVE.includes(r.status ?? ""));
  const withHandle = active.filter((r) => r.instagram);
  const popping = withHandle.filter((r) => r.latest?.popping);
  const lastRun = withHandle.map((r) => r.latest?.checked_at).filter(Boolean).sort().pop() ?? null;
  const score = (r: TrackerRow) => (r.latest?.popping ? 1e6 : 0) + (r.latest?.ratio ?? 0);
  const tracked = [...withHandle].sort((a, b) => score(b) - score(a));
  const noHandle = active.filter((r) => !r.instagram);

  async function checkNow() {
    "use server";
    await requireAdmin();
    const res = await runDailyCheck({ budgetMs: 240_000 });
    revalidatePath("/admin/instagram");
    redirect(`/admin/instagram?ran=${res.checked}-${res.due}`);
  }
  async function setHandle(formData: FormData) {
    "use server";
    await requireAdmin();
    const ok = await saveInstagram(String(formData.get("email") ?? ""), String(formData.get("instagram") ?? "")).catch(() => false);
    revalidatePath("/admin/instagram");
    redirect(`/admin/instagram?saved=${ok ? "1" : "0"}`);
  }

  const [ranChecked, ranDue] = (ran ?? "").split("-");

  return (
    <Shell viewer={viewer}>
      <div className="pt-10">
        <Link href="/admin" className="label text-xs text-chalk/60 hover:text-chalk">← Admin</Link>
        <p className="label mt-6 text-sm text-birch">Buyer tracker</p>
        <h1 className="font-display mt-3 text-6xl leading-none">Who&apos;s popping off</h1>
        <p className="mt-4 max-w-2xl text-chalk/75">
          Every buyer&apos;s Instagram, checked every {checkEveryDays() === 1 ? "day" : `${checkEveryDays()} days`}. Popping off means a Reel from the last {POP.days} days with{" "}
          {short(POP.minViews)}+ views and {POP.ratio}x their usual, or followers up {POP.followerGrowth * 100}% since the first check.
          Ask before you share anyone&apos;s results.
        </p>
        {missing && (
          <p className="mt-6 border-2 border-oak px-4 py-3 text-chalk/85">
            The tracker tables aren&apos;t set up yet. Run supabase/instagram.sql in Supabase &gt; SQL Editor.
          </p>
        )}
        {!hasScrapeCreators() && (
          <p className="mt-4 border-2 border-oak px-4 py-3 text-chalk/85">
            SCRAPECREATORS_API_KEY isn&apos;t in Vercel yet, so checks can&apos;t run.
          </p>
        )}
        {ran && (
          <p className="mt-4 text-sm text-birch">
            Checked {ranChecked} of {ranDue} due.{Number(ranChecked) < Number(ranDue) ? " Press Check now again for the rest." : ""}
          </p>
        )}
        {saved && <p className="mt-4 text-sm text-birch">{saved === "1" ? "Handle saved. It gets checked on the next run." : "That doesn't look like a handle."}</p>}

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [popping.length, "popping off now"],
            [withHandle.length, "buyers with a handle"],
            [noHandle.length, "buyers without one yet"],
            [day(lastRun), "last check"],
          ].map(([v, l]) => (
            <div key={String(l)} className="border-2 border-oak px-4 py-3">
              <p className="font-display text-4xl leading-none text-birch">{v}</p>
              <p className="mt-2 text-xs text-chalk/60">{l}</p>
            </div>
          ))}
        </div>
        <form action={checkNow} className="mt-4">
          <button type="submit" className="label rounded-full border-2 border-birch px-5 py-2 text-xs text-birch hover:bg-forest">
            Check now
          </button>
          <span className="ml-3 text-xs text-chalk/50">Only checks handles that are due. 1 credit per handle.</span>
        </form>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="label text-[10px] text-chalk/50">
              <tr className="border-b-2 border-oak">
                <th className="py-2 pr-3">Member</th>
                <th className="py-2 pr-3">Best Reel, last {POP.days} days</th>
                <th className="py-2 pr-3">vs usual</th>
                <th className="py-2 pr-3">Followers</th>
                <th className="py-2 pr-3">Plan</th>
                <th className="py-2">Joined</th>
              </tr>
            </thead>
            <tbody>
              {tracked.map((r) => {
                const c = r.latest;
                const gain = c?.followers != null && r.firstFollowers != null ? c.followers - r.firstFollowers : null;
                return (
                  <tr key={r.email} className={`border-b border-oak/50 align-top ${c?.popping ? "bg-forest/60" : ""}`}>
                    <td className="py-3 pr-3">
                      <a href={`https://www.instagram.com/${r.instagram}/`} target="_blank" rel="noreferrer" className="text-chalk hover:underline">
                        {c?.popping ? "🔥 " : ""}@{r.instagram}
                      </a>
                      <div className="break-all text-xs text-chalk/45">{r.email}</div>
                      {c?.error && <div className="text-xs text-birch/80">{c.error}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      {c?.best_url ? (
                        <a href={c.best_url} target="_blank" rel="noreferrer" className="text-birch hover:underline">
                          {fmt(c.best_views)} views
                        </a>
                      ) : (
                        <span className="text-chalk/40">{c ? "no Reel lately" : "not checked yet"}</span>
                      )}
                      {c?.best_caption && <div className="max-w-xs truncate text-xs text-chalk/45">{c.best_caption}</div>}
                    </td>
                    <td className="py-3 pr-3">
                      {c?.ratio != null ? <span className={c.ratio >= POP.ratio ? "text-birch" : "text-chalk/70"}>{c.ratio}x</span> : "–"}
                      <div className="text-xs text-chalk/45">usual {short(c?.usual_views)}</div>
                    </td>
                    <td className="py-3 pr-3">
                      {fmt(c?.followers)}
                      {gain != null && gain !== 0 && (
                        <div className={`text-xs ${gain > 0 ? "text-birch" : "text-chalk/45"}`}>
                          {gain > 0 ? "+" : ""}
                          {fmt(gain)} since first check
                        </div>
                      )}
                    </td>
                    <td className="py-3 pr-3 text-chalk/70">{r.plan}</td>
                    <td className="py-3 text-chalk/70">{day(r.joined)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tracked.length === 0 && <p className="mt-4 text-chalk/60">No handles yet.</p>}
        </div>

        <details className="mt-10">
          <summary className="label cursor-pointer text-xs text-birch">
            Buyers without a handle ({noHandle.length}). Add one if you know it.
          </summary>
          <ul className="mt-4 divide-y divide-oak/50 border-y border-oak/50">
            {noHandle.map((r) => (
              <li key={r.email} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                <span className="min-w-0 flex-1 break-all text-sm text-chalk/75">
                  {r.email} <span className="text-chalk/40">· {r.plan} · {day(r.joined)}</span>
                </span>
                <form action={setHandle} className="flex gap-2">
                  <input type="hidden" name="email" value={r.email} />
                  <input
                    name="instagram"
                    required
                    placeholder="@handle"
                    autoCapitalize="none"
                    className="w-40 border-2 border-oak bg-bedrock px-3 py-1.5 text-sm text-chalk outline-none focus:border-birch"
                  />
                  <button type="submit" className="label text-xs text-birch hover:text-chalk">Save</button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </Shell>
  );
}
