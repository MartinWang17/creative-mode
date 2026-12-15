import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { siteUrl } from "@/lib/env";
import { EMAIL_RE, emailTaken, sealTicket } from "@/lib/email-change";
import { requireViewer } from "@/lib/members";
import { offer } from "@/lib/offer";
import { createAuthClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  invalid: "That doesn't look like an email address. Check it and try again.",
  same: "That's the email you're already using.",
  taken: "That email already has its own membership, so it can't be used here.",
  send: "The confirmation email didn't send. Wait a minute and try again.",
  expired: "That confirmation link has expired or was opened while logged in to a different account. Start again below.",
  failed: `Something went wrong and nothing was changed. Try again, or email ${offer.supportEmail}.`,
  none: "There's no membership on this account to move.",
};

// Step 1 of changing the login email: the member types the new address and we email a confirmation link to it.
// Nothing changes until that link is opened (see /account/email/finish).
export default async function ChangeEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const viewer = await requireViewer("/account/email");
  const { sent, error } = await searchParams;

  async function start(formData: FormData) {
    "use server";
    const me = await requireViewer("/account/email");
    if (!me.member) redirect("/account/email?error=none");
    if (me.isAdmin) redirect("/account/email?error=failed"); // admin access is tied to a fixed email list
    const next = String(formData.get("email") ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(next) || next.length > 200) redirect("/account/email?error=invalid");
    if (next === me.email) redirect("/account/email?error=same");
    if (await emailTaken(next)) redirect("/account/email?error=taken");

    const base = siteUrl(await headers());
    const finish = `/account/email/finish?t=${sealTicket(me.email, next)}`;
    const supabase = await createAuthClient();
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: next,
      options: { emailRedirectTo: `${base}/auth/confirm?next=${encodeURIComponent(finish)}` },
    });
    if (sendError) {
      console.error("email change: signInWithOtp failed", sendError.status, sendError.code, sendError.message);
      redirect("/account/email?error=send");
    }
    redirect("/account/email?sent=1");
  }

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-xl pt-10">
        <Link href="/account" className="label text-sm text-chalk/72 hover:text-chalk">
          ← Account
        </Link>
        <h1 className="font-display mt-6 text-5xl leading-none sm:text-6xl">Change your login email</h1>

        {sent ? (
          <div className="mt-8 border-2 border-birch p-6">
            <p className="label text-sm text-birch">Check your new inbox</p>
            <p className="mt-3 text-chalk/85">
              I sent a login link to your new email. Open it and press the button. That confirms the address is yours
              and moves your membership to it.
            </p>
            <p className="mt-3 text-sm text-chalk/72">
              Nothing changes until you do that, so your current email keeps working for now. The link is good for one
              hour. Not there in a minute? Look in spam.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-5 text-chalk/85">
              Right now you log in with <b className="break-all text-chalk">{viewer.email}</b>. Type the email you want
              to use instead. Your membership, price and billing stay exactly the same.
            </p>
            {error && <p className="mt-6 border-2 border-oak px-4 py-3 text-birch">{ERRORS[error] ?? ERRORS.failed}</p>}
            {viewer.member && !viewer.isAdmin ? (
              <form action={start} className="mt-8 grid gap-5">
                <label className="label text-xs text-chalk/72">
                  New email
                  <input
                    name="email"
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="email"
                    autoCapitalize="none"
                    placeholder="you@example.com"
                    className="mt-2 block w-full border-2 border-oak bg-bedrock px-3 py-3 font-sans text-base normal-case tracking-normal text-chalk outline-none focus:border-birch"
                  />
                </label>
                <button
                  type="submit"
                  className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
                >
                  Send the confirmation link →
                </button>
                <p className="text-sm text-chalk/65">
                  You&apos;ll get a link at the new address. Opening it finishes the change. Receipts and member emails
                  go to the new address after that.
                </p>
              </form>
            ) : (
              <p className="mt-8 border-2 border-oak px-4 py-3 text-chalk/85">
                There&apos;s no membership on this account to move. If you paid with a different email, log in with
                that one, or write to {offer.supportEmail}.
              </p>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
