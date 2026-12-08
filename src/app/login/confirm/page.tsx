import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";

export const metadata: Metadata = { title: "Log in · Creative Mode", robots: { index: false, follow: false } };

type Search = Promise<{ token_hash?: string; type?: string; next?: string }>;

// Where the login email's link lands. Opening this page does not use up the link; pressing the button does.
// That way a link preview or an email scanner can't spend it before the member gets here.
export default async function ConfirmLoginPage({ searchParams }: { searchParams: Search }) {
  const { token_hash, type = "email", next = "/library" } = await searchParams;
  if (!token_hash) redirect("/login");

  return (
    <Shell>
      <div className="mx-auto max-w-md pt-16">
        <p className="label text-sm text-birch">Members</p>
        <h1 className="font-display mt-3 text-6xl">One tap to log in</h1>
        <p className="mt-6 text-chalk/80">Press the button and you&apos;re in.</p>
        <form action="/auth/confirm" method="post" className="mt-8 flex flex-col gap-4">
          <input type="hidden" name="token_hash" value={token_hash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:border-chalk hover:bg-chalk"
          >
            Log me in
          </button>
        </form>
        <p className="mt-6 text-sm text-chalk/50">
          This logs you in on the browser you&apos;re using right now. Each link works once.
        </p>
      </div>
    </Shell>
  );
}
