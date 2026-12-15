import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { requireViewer } from "@/lib/members";
import { foundingUpgrade, offer } from "@/lib/offer";

export const dynamic = "force-dynamic";

// The step before cancelling (Martin, Dec 11): founding members lose their price for good if they leave.
export default async function CancelPage() {
  const viewer = await requireViewer("/account/cancel");
  const m = viewer.member;
  if (!m?.stripe_subscription_id || !["active", "trialing", "past_due"].includes(m.status ?? "")) redirect("/account");
  const monthly = offer.plans.find((p) => p.id === "monthly")!;
  const annual = offer.plans.find((p) => p.id === "annual")!;
  const isAnnual = m.plan === "annual";
  const plan = isAnnual ? annual : monthly;
  const now = m.founding ? plan.founding.label : plan.public.label;
  const later = plan.public.label;
  const per = isAnnual ? " a year" : m.founding ? "" : plan.per;
  const canUpgrade = !isAnnual;
  const annualNow = foundingUpgrade(m.created_at) ? annual.founding.label : annual.public.label;

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-xl pt-10">
        <Link href="/account" className="label text-xs text-chalk/72 hover:text-chalk">← Account</Link>
        <div className="mt-6 border-2 border-birch p-6 sm:p-8">
          <p className="label text-sm text-birch">Before you go</p>
          <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">
            {m.founding ? "You'll lose your founding price forever" : "Are you sure?"}
          </h1>
          <div className="mt-6 space-y-4 text-chalk/85">
            {m.founding ? (
              <>
                <p>
                  You&apos;re paying <b className="text-chalk">{now}{per}</b>, the founding price, locked in for as long as you stay.
                </p>
                <p>
                  If you cancel, it&apos;s gone. Next launch the price goes up to <b className="text-birch">{later}{isAnnual ? " a year" : plan.per}</b>, and
                  that&apos;s what you&apos;d pay to come back.
                </p>
              </>
            ) : (
              <p>You&apos;ll lose access to every breakdown, the library and the AI Script Button at the end of your billing period.</p>
            )}
            <p>New breakdowns drop every week, so the next one might be the pattern that works for you.</p>
          </div>
          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/account"
              className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-center text-sm text-bedrock hover:bg-chalk"
            >
              Keep my {m.founding ? "founding price" : "membership"}
            </Link>
            {canUpgrade && (
              <Link
                href="/account/upgrade"
                className="label rounded-full border-2 border-chalk px-6 py-4 text-center text-sm text-chalk hover:bg-chalk hover:text-bedrock"
              >
                Switch to annual instead · {annualNow}/yr
              </Link>
            )}
            <form action="/api/portal" method="post" className="text-center">
              <input type="hidden" name="flow" value="cancel" />
              <button type="submit" className="label px-4 py-3 text-xs text-chalk/65 underline hover:text-chalk">
                Cancel anyway
              </button>
            </form>
          </div>
        </div>
        <p className="mt-6 text-sm text-chalk/65">{offer.guarantee}</p>
      </div>
    </Shell>
  );
}
