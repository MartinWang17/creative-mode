import Link from "next/link";
import Shell from "@/components/Shell";
import { requireViewer } from "@/lib/members";
import { joinHref } from "@/lib/offer";
import { myReviews } from "@/lib/reel-reviews";
import { submitReelReview } from "./actions";

export const dynamic = "force-dynamic";

const NOTES: Record<string, string> = {
  sent: "Got it. Your Reel is in the queue, and you'll hear from me before January 1, 2027.",
  link: "That link didn't work. Paste the link to your Reel on Instagram, TikTok or YouTube.",
  already: "You've already sent your Reel. It's in the queue below.",
  error: "Something went wrong. Try again in a minute, or email me your Reel link.",
};

// Annual members send one Reel for Martin to review. Monthly members see how to get it.
export default async function ReelReviewPage({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const viewer = await requireViewer("/reel-review");
  const { note } = await searchParams;
  const annual = viewer.isAdmin || (viewer.hasAccess && viewer.member?.plan === "annual");
  const { rows } = annual ? await myReviews(viewer.email) : { rows: [] };
  const canSend = annual && (rows.length === 0 || viewer.isAdmin);

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-2xl pt-10">
        <p className="label text-sm text-birch">Annual members</p>
        <h1 className="font-display mt-3 text-6xl leading-none sm:text-7xl">Get your Reel reviewed</h1>
        <p className="mt-5 text-lg text-chalk/85">
          Send me one Reel and the one thing you want to know about it. I&apos;ll watch it and tell you what I&apos;d
          change, delivered before January 1, 2027.
        </p>

        {note && NOTES[note] && (
          <p className={`mt-6 border-2 px-4 py-3 ${note === "sent" ? "border-birch text-birch" : "border-oak text-chalk/85"}`}>
            {NOTES[note]}
          </p>
        )}

        {!annual && (
          <div className="mt-8 border-2 border-birch bg-forest p-6">
            <p className="text-chalk/90">Reel reviews come with the annual plan.</p>
            <Link
              href={viewer.hasAccess ? "/account" : joinHref()}
              className="label mt-5 inline-block rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
            >
              {viewer.hasAccess ? "Upgrade to annual →" : "Join →"}
            </Link>
          </div>
        )}

        {canSend && (
          <form action={submitReelReview} className="mt-8 grid gap-5">
            <label className="label text-xs text-chalk/72">
              Link to your Reel
              <input
                name="reel_url"
                type="url"
                required
                placeholder="https://www.instagram.com/reel/…"
                className="mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-3 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch"
              />
            </label>
            <label className="label text-xs text-chalk/72">
              Your question and any context (optional)
              <textarea
                name="question"
                rows={6}
                maxLength={2000}
                placeholder="Why did this one stall at 2K views? Add anything that helps me give better feedback: your niche, what you were going for, what you already tried."
                className="mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-3 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch"
              />
              <span className="mt-1 block font-sans text-sm normal-case tracking-normal text-chalk/55">Up to 2,000 characters.</span>
            </label>
            <button
              type="submit"
              className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
            >
              Send my Reel →
            </button>
            <p className="text-sm text-chalk/55">One Reel per member, so pick the one you most want feedback on.</p>
          </form>
        )}

        {rows.length > 0 && (
          <ul className="mt-10 divide-y-2 divide-oak border-y-2 border-oak">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0">
                  <a href={r.reel_url} target="_blank" rel="noreferrer" className="break-all text-chalk underline-offset-4 hover:underline">
                    {r.reel_url}
                  </a>
                  {r.question && <p className="mt-1 whitespace-pre-wrap text-sm text-chalk/65">{r.question}</p>}
                </div>
                <span className={`label text-xs ${r.status === "done" ? "text-birch" : "text-chalk/72"}`}>
                  {r.status === "done" ? "Reviewed ✓" : "Waiting"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
