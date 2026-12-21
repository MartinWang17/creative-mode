import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Shell from "@/components/Shell";
import ReelBreakdown from "@/components/ReelBreakdown";
import { requireViewer } from "@/lib/members";
import { canSeeReels, getReel, withUrls } from "@/lib/reels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

// A Reel breakdown as its own page, for shared links. In the library the same breakdown opens in a panel.
export default async function ReelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await requireViewer(`/reels/${slug}`);
  if (!canSeeReels(viewer)) redirect("/library");
  const reel = await getReel(slug);
  if (!reel) notFound();

  return (
    <Shell viewer={viewer}>
      <div className="mx-auto max-w-3xl pt-8">
        <Link href="/reels" className="label text-xs text-chalk/72 hover:text-chalk">
          ← All Reels
        </Link>
        <div className="mt-6">
          <ReelBreakdown reel={withUrls(reel)} />
        </div>
      </div>
    </Shell>
  );
}
