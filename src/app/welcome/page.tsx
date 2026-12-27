import Link from "next/link";
import Shell from "@/components/Shell";
import { hasStripe } from "@/lib/env";
import { getStripe } from "@/lib/stripe";
import { getSettings, reelReviewsLeft } from "@/lib/settings";
import { addInstagramAfterCheckout } from "@/app/instagram-actions";

type Search = Promise<{ session_id?: string; email_moved?: string; email_error?: string; ig?: string }>;

const EMAIL_ERRORS: Record<string, string> = {
  invalid: "That doesn't look like an email address. Try again.",
  taken: "That email already has an active membership. Email martin@joincreativemode.com and we'll sort it out.",
  late: "Email changes here only work in the first 48 hours. Email martin@joincreativemode.com and we'll change it for you.",
  session: "We couldn't find that purchase. Email martin@joincreativemode.com and we'll change it for you.",
  failed: "Something went wrong. Try again, or email martin@joincreativemode.com.",
};

// Stripe sends buyers here after paying.
export default async function WelcomePage({ searchParams }: { searchParams: Search }) {
  const { session_id, email_moved, email_error, ig } = await searchParams;
  // Only mention the Reel review while some of the first 100 spots are still open.
  const reviewOpen = (await getSettings()).reelReviewBonus && (await reelReviewsLeft()) > 0;
  let email: string | null = null;
  if (session_id && hasStripe()) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(session_id, { expand: ["customer"] });
      const customer = session.customer;
      // The customer's email is the live one (it changes if they used "Use a different email" below).
      email =
        (customer && typeof customer !== "string" && !customer.deleted ? customer.email : null) ??
        session.customer_details?.email ??
        null;
    } catch {
      email = null;
    }
  }
  return (
    <Shell>
      <div className="mx-auto max-w-2xl pt-16">
        <p className="label text-sm text-birch">You&apos;re in</p>
        <h1 className="font-display mt-3 text-6xl sm:text-7xl">Welcome in 🎉</h1>
        <div className="mt-8 space-y-4 text-lg text-chalk/85">
          <p>Quick thing before you start.</p>
          <p className="font-display text-3xl leading-none text-chalk">This is a shortcut, not a magic button.</p>
          <p>
            I did the studying for you: hours of breaking down what&apos;s actually working right now. Your job is to
            take one pattern each week and put it into your own niche and your own story.
          </p>
          <p>
            Don&apos;t get discouraged if your first few don&apos;t pop. It took me 10 months and a lot of posts to
            figure this out the hard way. When I started using patterns on a new account, <b className="text-birch">8 of
            my first 11 went viral.</b> You won&apos;t need anywhere near as many tries as I did, but you do need to keep
            showing up.
          </p>
          <p>
            One rule for using the breakdowns: <b className="text-chalk">make at least 3 videos with a breakdown before you judge it.</b>{" "}
            The first one is you learning how they do it. By the third you&apos;ll know if you actually like making it. If
            you do, keep going, because every pattern in here is proven to work.
          </p>
          <p>Here&apos;s how to start:</p>
        </div>
        <ol className="mt-6 divide-y-2 divide-oak border-y-2 border-oak">
          <li className="flex gap-4 py-4">
            <span className="font-display text-3xl leading-none text-birch">1</span>
            <span className="text-chalk/85">
              <b className="text-chalk">Log in.</b> There are no passwords. Use the email you just paid with
              {email ? ` (${email})` : ""} and we&apos;ll send you a link.
            </span>
          </li>
          <li className="flex gap-4 py-4">
            <span className="font-display text-3xl leading-none text-birch">2</span>
            <span className="text-chalk/85">
              <b className="text-chalk">Watch the free training in Resources.</b> It shows you how to turn any breakdown
              into your next Reel.
            </span>
          </li>
          <li className="flex gap-4 py-4">
            <span className="font-display text-3xl leading-none text-birch">3</span>
            <span className="text-chalk/85">
              <b className="text-chalk">Open this week&apos;s breakdown in the Library.</b> Pick one pattern, then use the
              AI Script Button to turn your own idea into a script.
            </span>
          </li>
        </ol>
        {email && session_id && (
          <div className="mt-6 border-2 border-oak px-5 py-4">
            <p className="text-chalk/85">
              Your membership is on <b className="text-chalk">{email}</b>.
            </p>
            {email_moved && <p className="mt-2 text-sm text-birch">Done. Log in with this email from now on.</p>}
            {email_error && <p className="mt-2 text-sm text-birch">{EMAIL_ERRORS[email_error] ?? EMAIL_ERRORS.failed}</p>}
            <details className="mt-3" open={!!email_error}>
              <summary className="label cursor-pointer text-xs text-birch">Not the email you use? Change it</summary>
              <p className="mt-3 text-sm text-chalk/80">
                Apple Pay, Google Pay and Link sometimes fill in a different email (like your Apple ID). Pick the one you
                want to log in with.
              </p>
              <form action="/api/welcome/email" method="post" className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input type="hidden" name="session_id" value={session_id} />
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="min-w-0 flex-1 border-2 border-oak bg-bedrock px-4 py-3 text-chalk outline-none focus:border-birch"
                />
                <button
                  type="submit"
                  className="label rounded-full border-2 border-birch px-5 py-3 text-xs text-birch hover:bg-forest"
                >
                  Use this email
                </button>
              </form>
            </details>
          </div>
        )}
        {session_id && (
          <div className="mt-6 border-2 border-oak px-5 py-4">
            {ig === "saved" ? (
              <p className="text-chalk/85">
                <b className="text-birch">Got it.</b> I&apos;ll keep an eye out for your Reels. When one pops off, I want to hear about it.
              </p>
            ) : (
              <>
                <p className="text-chalk/85">
                  <b className="text-chalk">What&apos;s your Instagram?</b> I want to see what you post with this, and cheer you on
                  when a Reel takes off.
                </p>
                {ig === "bad" && <p className="mt-2 text-sm text-birch">That doesn&apos;t look like an Instagram handle. Try again, like @yourname.</p>}
                <form action={addInstagramAfterCheckout} className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input type="hidden" name="session_id" value={session_id} />
                  <input
                    name="instagram"
                    required
                    autoComplete="off"
                    autoCapitalize="none"
                    placeholder="@yourname"
                    className="min-w-0 flex-1 border-2 border-oak bg-bedrock px-4 py-3 text-chalk outline-none focus:border-birch"
                  />
                  <button type="submit" className="label rounded-full border-2 border-birch px-5 py-3 text-xs text-birch hover:bg-forest">
                    Save
                  </button>
                </form>
              </>
            )}
          </div>
        )}
        {reviewOpen && (
          <p className="mt-6 text-chalk/85">
            <b className="text-birch">Joined annual?</b> Send me the Reel you want reviewed from{" "}
            <Link href="/reel-review" className="text-birch underline">
              Get your Reel reviewed
            </Link>{" "}
            once you&apos;re logged in.
          </p>
        )}
        <Link
          href="/login"
          className="label mt-8 inline-block rounded-full border-2 border-chalk px-6 py-4 text-sm text-chalk hover:bg-chalk hover:text-bedrock"
        >
          Log in to start
        </Link>
      </div>
    </Shell>
  );
}
