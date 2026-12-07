import Link from "next/link";
import Shell from "@/components/Shell";
import { requireAdmin } from "@/lib/members";
import { currentMonth, isMonth, monthLabel, voteMonths, voteTally } from "@/lib/votes";

export const dynamic = "force-dynamic";

// Private tally of "Vote for your creator", one month at a time.
export default async function AdminVotesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const viewer = await requireAdmin();
  const { month: asked } = await searchParams;
  const month = isMonth(asked) ? asked : currentMonth();
  const [{ rows, tally, missing }, months] = await Promise.all([voteTally(month), voteMonths()]);
  const top = tally[0]?.votes ?? 0;

  return (
    <Shell viewer={viewer}>
      <div className="pt-10">
        <Link href="/admin" className="label text-xs text-chalk/60 hover:text-chalk">← Admin</Link>
        <p className="label mt-6 text-sm text-birch">Creator votes</p>
        <h1 className="font-display mt-3 text-6xl leading-none">{monthLabel(month)}</h1>
        {missing && (
          <p className="mt-6 border-2 border-oak px-4 py-3 text-chalk/85">
            The votes table isn&apos;t set up yet. Run the creator_votes SQL in Supabase.
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {months.map((m) => (
            <Link
              key={m}
              href={`/admin/votes?month=${m}`}
              className={`label rounded-full border-2 px-3 py-1 text-xs ${m === month ? "border-birch bg-birch text-bedrock" : "border-oak text-chalk/70 hover:text-chalk"}`}
            >
              {monthLabel(m)}
            </Link>
          ))}
          <a href={`/admin/votes/csv?month=${month}`} className="label ml-auto text-xs text-birch hover:text-chalk">
            Download CSV
          </a>
        </div>
        <p className="mt-6 text-chalk/70">
          {rows.length} {rows.length === 1 ? "vote" : "votes"} from {rows.length} {rows.length === 1 ? "member" : "members"} ·{" "}
          {tally.length} {tally.length === 1 ? "creator" : "creators"}
        </p>
        {tally.length === 0 ? (
          <p className="mt-6 text-chalk/60">No votes yet this month.</p>
        ) : (
          <ol className="mt-6 divide-y-2 divide-oak border-y-2 border-oak">
            {tally.map((t, i) => (
              <li key={t.handle} className="grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-4 py-3">
                <span className="font-display text-2xl text-chalk/50">{i + 1}</span>
                <div className="min-w-0">
                  <a href={`https://www.instagram.com/${t.handle}/`} target="_blank" rel="noreferrer" className="break-all text-chalk hover:underline">
                    @{t.handle}
                  </a>
                  <div className="mt-2 h-1.5 bg-oak/40">
                    <div className="h-full bg-birch" style={{ width: `${Math.max(4, (t.votes / top) * 100)}%` }} />
                  </div>
                </div>
                <span className="font-display text-3xl text-birch">{t.votes}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Shell>
  );
}
