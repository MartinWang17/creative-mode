import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import ReelLibrary from "@/components/ReelLibrary";
import { requireViewer } from "@/lib/members";
import { canSeeReels, LANES, listReels, REELS_OPEN_TO_MEMBERS } from "@/lib/reels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reel library", robots: { index: false, follow: false } };

// The Reel library: find your lane or niche, pick a Reel, see exactly why it worked and how to make it yours.
export default async function ReelsPage() {
  const viewer = await requireViewer("/reels");
  if (!canSeeReels(viewer)) redirect("/library");
  const reels = await listReels();

  return (
    <Shell viewer={viewer}>
      <div className="pt-10">
        {!REELS_OPEN_TO_MEMBERS && (
          <p className="label mb-6 inline-block border-2 border-oak px-3 py-2 text-xs text-chalk/80">
            Only you can see this page. Members can&apos;t yet.
          </p>
        )}
        <p className="label text-sm text-birch">Reel library</p>
        <h1 className="font-display mt-3 text-6xl leading-none sm:text-7xl">Find a Reel to copy</h1>
        <p className="mt-5 max-w-2xl text-lg text-chalk/85">
          Every niche falls into one of 3 lanes. Pick yours (or just tap your niche), open any Reel, and I&apos;ll show
          you frame by frame what they did, why it worked, and how to make it yours.
        </p>
        <ReelLibrary reels={reels} lanes={LANES.map((l) => ({ ...l }))} />
      </div>
    </Shell>
  );
}
