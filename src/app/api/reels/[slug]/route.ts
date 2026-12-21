import { NextResponse } from "next/server";
import { getViewer } from "@/lib/members";
import { canSeeReels, getReel, withUrls } from "@/lib/reels";

// One Reel's full breakdown, for the slide-over panel on /reels.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const viewer = await getViewer();
  if (!canSeeReels(viewer)) return new NextResponse("Not found", { status: 404 });
  const { slug } = await params;
  const reel = await getReel(slug);
  if (!reel) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json(withUrls(reel), { headers: { "Cache-Control": "private, no-store" } });
}
