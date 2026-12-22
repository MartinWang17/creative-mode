import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import Shell from "@/components/Shell";
import { hasSupabase, siteUrl } from "@/lib/env";
import { createAuthClient } from "@/lib/supabase/server";
import { LOGIN_CODE_ENABLED, LOGIN_EMAIL_COOKIE } from "@/lib/login";

type Search = Promise<{ next?: string; sent?: string; error?: string; why?: string }>;

// Email magic link login. No passwords.
export default async function LoginPage({ searchParams }: { searchParams: Search }) {
  const { next = "/library", sent, error, why } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/library";

  // Already logged in on this browser? Skip the form.
  if (hasSupabase() && !sent && !error) {
    const supabase = await createAuthClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect(safeNext);
  }

  async function sendLink(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const nextPath = String(formData.get("next") ?? "/library");
    if (!email || !hasSupabase()) redirect(`/login?error=email`);
    const base = siteUrl(await headers());
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${base}/auth/confirm?next=${encodeURIComponent(nextPath)}` },
    });
    if (error) {
      console.error("signInWithOtp failed", error.status, error.code, error.message);
      redirect(`/login?error=send&why=${encodeURIComponent(error.message.slice(0, 160))}`);
    }
    (await cookies()).set(LOGIN_EMAIL_COOKIE, email, { maxAge: 60 * 60, path: "/login", sameSite: "lax", httpOnly: true, secure: true });
    redirect(`/login?sent=1&next=${encodeURIComponent(nextPath)}`);
  }

  // The code from the email, typed into this tab. Logs in right here, whatever app the email was opened in.
  async function useCode(formData: FormData) {
    "use server";
    const token = String(formData.get("code") ?? "").replace(/\D/g, "");
    const nextRaw = String(formData.get("next") ?? "/library");
    const nextPath = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/library";
    const jar = await cookies();
    const email = jar.get(LOGIN_EMAIL_COOKIE)?.value ?? "";
    const back = `/login?sent=1&error=code&next=${encodeURIComponent(nextPath)}`;
    if (!email || token.length < 6 || !hasSupabase()) redirect(back);
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error) {
      console.error("verifyOtp (code) failed", error.status, error.code, error.message);
      redirect(back);
    }
    jar.delete({ name: LOGIN_EMAIL_COOKIE, path: "/login" });
    redirect(nextPath);
  }

  return (
    <Shell>
      <div className="mx-auto max-w-md pt-16">
        <p className="label text-sm text-birch">Members</p>
        <h1 className="font-display mt-3 text-6xl">Log in</h1>
        {sent ? (
          <>
            <p className="mt-6 text-chalk/85">
              Check your email. {LOGIN_CODE_ENABLED ? "Type the code from it here and you stay logged in on this tab. The link in it works too." : "The link in it logs you in."} If you don&apos;t see it in a minute, look in spam.
            </p>
            {LOGIN_CODE_ENABLED && (
              <form action={useCode} className="mt-8 flex flex-col gap-4">
                <input type="hidden" name="next" value={safeNext} />
                <label className="label text-xs text-chalk/72" htmlFor="code">
                  Code from the email
                </label>
                <input
                  id="code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]{6,12}"
                  required
                  autoFocus
                  className="border-2 border-oak bg-bedrock px-4 py-3 text-2xl tracking-[0.3em] text-chalk outline-none focus:border-birch"
                  placeholder="123456"
                />
                <button
                  type="submit"
                  className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:border-chalk hover:bg-chalk"
                >
                  Log me in
                </button>
                {error === "code" && (
                  <p className="text-sm text-birch">
                    That code didn&apos;t work. Check it, or <a className="underline" href="/login">ask for a new one</a>.
                  </p>
                )}
              </form>
            )}
          </>
        ) : (
          <form action={sendLink} className="mt-8 flex flex-col gap-4">
            <input type="hidden" name="next" value={next} />
            <label className="label text-xs text-chalk/72" htmlFor="email">
              Email you bought with
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="border-2 border-oak bg-bedrock px-4 py-3 text-chalk outline-none focus:border-birch"
              placeholder="you@example.com"
            />
            <p className="text-sm text-chalk/72">
              Paid with Apple Pay, Google Pay or Link? Use the email on your Stripe receipt. It&apos;s often your
              Apple ID or Google email, not the one you usually use.
            </p>
            <button
              type="submit"
              className="label rounded-full border-2 border-chalk px-6 py-4 text-sm text-chalk hover:bg-chalk hover:text-bedrock"
            >
              Email me a login link
            </button>
            {error && (
              <p className="text-sm text-birch">
                {error === "link"
                  ? "That link has expired or was already used. Request a new one below."
                  : "Couldn't send the link. Check the email and try again."}
                {why && <span className="mt-1 block text-sm text-chalk/65">Reason: {why}</span>}
              </p>
            )}
            {!hasSupabase() && (
              <p className="text-sm text-chalk/65">Login isn&apos;t set up yet.</p>
            )}
          </form>
        )}
      </div>
    </Shell>
  );
}
