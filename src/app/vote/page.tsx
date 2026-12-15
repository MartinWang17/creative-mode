import Link from "next/link";
import Shell from "@/components/Shell";
import { requireViewer } from "@/lib/members";
import { joinHref, offer } from "@/lib/offer";
import { currentMonth, monthLabel, myVote } from "@/lib/votes";
import { castVote, removeVote, sendRequest } from "./actions";

export const dynamic = "force-dynamic";

const NOTES: Record<string, string> = {
  saved: "Vote saved. You can change it any time this month.",
  removed: "Vote removed. You can vote again any time this month.",
  handle: "That doesn't look like a handle. Type it like @creatorname.",
  error: "Something went wrong. Try again in a minute.",
  sent: "Got it, thank you. I read every one of these.",
  empty: "Type what you want to see more of first.",
};

const input =
  "mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-3 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch";

// Members vote for the creator they want broken down next. One vote a month; votes stay private.
export default async function VotePage({ searchParams }: { searchParams: Promise<{ note?: string }> }) {
  const viewer = await requireViewer("/vote");
  const { note } = await searchParams;
  const month = currentMonth();
  const { vote, missing } = viewer.hasAccess ? await myVote(viewer.email, month) : { vote: null, missing: false };

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-2xl pt-10">
        <p className="label text-sm text-birch">Members · {monthLabel(month)}</p>
        <h1 className="font-display mt-3 text-6xl leading-none sm:text-7xl">Vote for your creator</h1>
        <p className="mt-5 text-lg text-chalk/85">
          Who do you want me to break down next? Type their handle. You get one vote a month, and you can change it any
          time before the month ends. Votes are private: only I see them.
        </p>

        {note && NOTES[note] && (
          <p className={`mt-6 border-2 px-4 py-3 ${note === "saved" || note === "sent" ? "border-birch text-birch" : "border-oak text-chalk/85"}`}>
            {NOTES[note]}
          </p>
        )}

        {!viewer.hasAccess ? (
          <div className="mt-8 border-2 border-birch bg-forest p-6">
            <p className="text-chalk/90">Voting is for members.</p>
            <Link
              href={joinHref()}
              className="label mt-5 inline-block rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
            >
              Join →
            </Link>
          </div>
        ) : missing ? (
          <p className="mt-8 border-2 border-oak px-4 py-3 text-chalk/85">Voting opens soon. Check back in a bit.</p>
        ) : (
          <>
            {vote && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-2 border-birch p-5">
                <div>
                  <p className="label text-xs text-chalk/72">Your vote this month</p>
                  <p className="font-display mt-1 text-4xl leading-none text-birch">@{vote.handle}</p>
                </div>
                <form action={removeVote}>
                  <button type="submit" className="label px-2 py-2 text-xs text-chalk/72 hover:text-chalk">
                    Remove my vote
                  </button>
                </form>
              </div>
            )}
            <form action={castVote} className="mt-8 grid gap-5">
              <label className="label text-xs text-chalk/72">
                {vote ? "Change your vote" : "Creator's handle"}
                <input name="handle" required maxLength={120} placeholder="@martinwang.mp4" autoComplete="off" className={input} />
              </label>
              <button
                type="submit"
                className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
              >
                {vote ? "Change my vote →" : "Cast my vote →"}
              </button>
              <p className="text-sm text-chalk/65">
                Instagram handle works best. A profile link works too. Voting resets on the 1st of each month.
              </p>
            </form>
          </>
        )}

        {viewer.hasAccess && (
          <div id="more" className="mt-16 scroll-mt-24 border-t-2 border-oak pt-10">
            <h2 className="font-display text-4xl leading-none sm:text-5xl">What do you want more of?</h2>
            <p className="mt-4 text-lg text-chalk/85">
              Tell me exactly what would help you most. A niche, a type of creator, a format, something that confused
              you, something missing. This goes straight to me and nobody else sees it.
            </p>
            <form action={sendRequest} className="mt-6 grid gap-5">
              <label className="label text-xs text-chalk/72">
                Your answer
                <textarea
                  name="answer"
                  required
                  rows={5}
                  maxLength={4000}
                  placeholder="I'd love to see more..."
                  className={input}
                />
              </label>
              <button
                type="submit"
                className="label rounded-full border-2 border-birch px-6 py-4 text-sm text-birch hover:bg-forest"
              >
                Send it to Martin →
              </button>
              <p className="text-sm text-chalk/65">
                Need help with your account or billing? Email {offer.supportEmail} instead.
              </p>
            </form>
          </div>
        )}
      </div>
    </Shell>
  );
}
