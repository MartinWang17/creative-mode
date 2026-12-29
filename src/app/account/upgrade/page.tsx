import Link from "next/link";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { requireViewer } from "@/lib/members";
import { offer } from "@/lib/offer";
import { money, previewAnnualUpgrade } from "@/lib/upgrade-preview";

export const dynamic = "force-dynamic";

// Step before any charge: shows the exact amount, then asks the member to confirm.
export default async function ConfirmUpgradePage({
  searchParams,
}: {
  searchParams: Promise<{ changed?: string }>;
}) {
  const viewer = await requireViewer("/account/upgrade");
  const m = viewer.member;
  const { changed } = await searchParams;
  if (!m?.stripe_subscription_id || m.plan !== "monthly") redirect("/account?upgrade=none");

  let preview: Awaited<ReturnType<typeof previewAnnualUpgrade>> = null;
  try {
    preview = await previewAnnualUpgrade(m.stripe_subscription_id);
  } catch (err) {
    console.error("upgrade preview failed", err);
  }
  if (!preview) redirect("/account?upgrade=error");

  const annual = offer.plans.find((p) => p.id === "annual")!;
  const annualPrice = preview.founding ? annual.founding.label : annual.public.label;
  const renews = preview.renews?.toLocaleDateString("en-US", { dateStyle: "long" });

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-xl pt-10">
        <p className="label text-sm text-birch">Upgrade to annual</p>
        <h1 className="font-display mt-3 text-5xl sm:text-6xl">Check this before you pay</h1>
        {changed && (
          <p className="mt-6 text-sm text-birch">The amount changed since you last looked. Please check it again.</p>
        )}

        <dl className="mt-8 divide-y-2 divide-oak border-y-2 border-oak">
          <Row label="Annual plan">
            {annualPrice}/year{preview.founding ? " (founding price, locked for life)" : ""}
          </Row>
          <Row label="Credit">
            {preview.credit > 0
              ? `-${money(preview.credit, preview.currency)} for the unused part of your current billing period`
              : "None"}
          </Row>
          {preview.tax > 0 && <Row label="GST/HST">{money(preview.tax, preview.currency)}</Row>}
          <Row label="Charged today">
            <b className="text-birch">{money(preview.amountDue, preview.currency)}</b> to{" "}
            {preview.card ? `your ${preview.card.brand} ending ${preview.card.last4}` : "the card you joined with"}
          </Row>
          {renews && <Row label="Renews">{renews}, then once a year until you cancel</Row>}
        </dl>

        <form action="/api/portal" method="post" className="mt-4 text-sm text-chalk/85">
          <input type="hidden" name="back" value="upgrade" />
          Want to use a different card?{" "}
          <button type="submit" className="underline decoration-birch underline-offset-4 hover:text-chalk">
            Update it in Manage billing first
          </button>
          .
        </form>

        <p className="mt-6 text-chalk/85">
          Your monthly plan stops and your yearly plan starts today. You get the annual bonuses right away. {offer.guarantee}
        </p>

        <form action="/api/upgrade" method="post" className="mt-8 flex flex-wrap items-center gap-4">
          <input type="hidden" name="confirm" value="1" />
          <input type="hidden" name="expected" value={preview.amountDue} />
          <button
            type="submit"
            className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
          >
            Confirm and pay {money(preview.amountDue, preview.currency)}
          </button>
          <Link href="/account" className="label px-4 py-4 text-sm text-chalk/80 hover:text-chalk">
            Cancel
          </Link>
        </form>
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
