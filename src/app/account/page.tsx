import Link from "next/link";
import Shell from "@/components/Shell";
import { requireViewer } from "@/lib/members";
import { foundingUpgrade, joinHref, offer } from "@/lib/offer";

export const dynamic = "force-dynamic";

const UPGRADE_NOTES: Record<string, string> = {
  done: "You're on annual now, at the founding price. The annual bonuses are yours.",
  error: "The upgrade didn't go through. Check your card under Manage billing, then try again.",
  none: "Nothing to upgrade on this account.",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ upgrade?: string; cancelled?: string; email?: string }>;
}) {
  const viewer = await requireViewer("/account");
  const m = viewer.member;
  const { upgrade, cancelled, email: emailNote } = await searchParams;
  const note = emailNote === "changed" ? "Done. This is your login email from now on. Receipts and member emails go here too." : upgrade ? UPGRADE_NOTES[upgrade] : cancelled ? "Your membership is cancelled. You keep access until the end of the period you paid for." : null;
  const annual = offer.plans.find((p) => p.id === "annual")!;
  // Monthly members can move to annual; while the cart is open that means the founding price.
  const canUpgrade =
    m?.plan === "monthly" && m.status != null && ["active", "trialing", "past_due"].includes(m.status);
  const foundingNow = foundingUpgrade(m?.created_at);
  const annualPrice = foundingNow ? annual.founding.label : annual.public.label;
  const renews = m?.current_period_end
    ? new Date(m.current_period_end).toLocaleDateString("en-US", { dateStyle: "long" })
    : null;

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-xl pt-10">
        <p className="label text-sm text-birch">Account</p>
        <h1 className="font-display mt-3 break-all text-4xl leading-none sm:text-6xl">{viewer.email}</h1>

        <dl className="mt-10 divide-y-2 divide-oak border-y-2 border-oak">
          <Row label="Plan">
            {m?.plan ? `${offer.product} · ${m.plan}${m.founding ? " · founding price" : ""}` : "No membership"}
          </Row>
          <Row label="Status">{m?.status ?? (viewer.isAdmin ? "admin" : "none")}</Row>
          {renews && <Row label={m?.status === "canceled" ? "Access until" : "Renews"}>{renews}</Row>}
        </dl>

        {note && <p className="mt-6 text-sm text-birch">{note}</p>}

        {canUpgrade && (
          <div className="mt-8 border-2 border-birch p-6">
            <p className="label text-sm text-birch">Upgrade to annual</p>
            <p className="mt-3 text-chalk/85">
              Switch to {annualPrice}/year{foundingNow ? ", the founding price, locked for life" : ""}, and get
              the annual bonuses (the Hook Vault, the Trial Reels Playbook and the Script Pack). You&apos;ll see the exact amount and confirm before anything is charged.
            </p>
            <Link
              href="/account/upgrade"
              className="label mt-5 inline-block rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
            >
              See the upgrade · {annualPrice}/yr
            </Link>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-4">
          {m?.stripe_customer_id ? (
            <form action="/api/portal" method="post">
              <button
                type="submit"
                className="label rounded-full border-2 border-chalk px-6 py-4 text-sm text-chalk hover:bg-chalk hover:text-bedrock"
              >
                Manage billing
              </button>
            </form>
          ) : (
            <Link
              href={joinHref()}
              className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
            >
              Become a member
            </Link>
          )}
          {m?.stripe_subscription_id && m.status != null && ["active", "trialing", "past_due"].includes(m.status) && (
            <Link href="/account/cancel" className="label px-4 py-4 text-sm text-chalk/72 hover:text-chalk">
              Cancel membership
            </Link>
          )}
          {m && !viewer.isAdmin && (
            <Link href="/account/email" className="label px-4 py-4 text-sm text-chalk/72 hover:text-chalk">
              Change email
            </Link>
          )}
          <form action="/auth/signout" method="post">
            <button type="submit" className="label px-4 py-4 text-sm text-chalk/72 hover:text-chalk">
              Log out
            </button>
          </form>
        </div>
        <div className="mt-10 border-2 border-oak p-6">
          <p className="label text-sm text-birch">Need help?</p>
          <p className="mt-3 text-chalk/85">
            For help, support or feedback, email{" "}
            <a href={`mailto:${offer.supportEmail}`} className="text-chalk underline decoration-birch underline-offset-4">
              {offer.supportEmail}
            </a>
            . That&apos;s the fastest way to get an answer. Please don&apos;t DM me on Instagram for support, messages get
            buried there.
          </p>
        </div>
        <p className="mt-10 text-sm text-chalk/65">{offer.guarantee}</p>
      </div>
    </Shell>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-4 sm:flex-row sm:gap-8">
      <dt className="label w-32 shrink-0 text-xs text-chalk/72">{label}</dt>
      <dd className="text-chalk/85">{children}</dd>
    </div>
  );
}
