import { NextResponse, type NextRequest } from "next/server";
import { hasSupabase } from "@/lib/env";
import { getViewer } from "@/lib/members";
import { BUCKET, canOpen, getResource, isHtmlFile, signedUrl, visible } from "@/lib/resources";
import { createAdminClient } from "@/lib/supabase/server";
import { FRAME_SANDBOX, withFrameStore } from "@/lib/frame-store";

// Download a resource file. Checks the membership, then sends the member to a link that works for a minute.
// HTML resources (playbooks, checklists) are instead served for the frame on /resources/[slug], sandboxed
// so their scripts get a throwaway origin and can't touch the member's login cookies.
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!hasSupabase()) return new NextResponse("Not found", { status: 404 });
  const r = await getResource(slug);
  const viewer = await getViewer();
  if (!r || !r.storage_path || !visible(r, viewer)) return new NextResponse("Not found", { status: 404 });
  if (!canOpen(r, viewer)) return new NextResponse("Members only", { status: 403 });
  if (isHtmlFile(r.storage_path) && request.nextUrl.searchParams.get("view") === "1") {
    const { data } = await createAdminClient().storage.from(BUCKET).download(r.storage_path);
    if (!data) return new NextResponse("File missing", { status: 404 });
    return new NextResponse(withFrameStore(await data.text()), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-security-policy": FRAME_SANDBOX,
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex",
      },
    });
  }
  const url = await signedUrl(r.storage_path, 60, true);
  if (!url) return new NextResponse("File missing", { status: 404 });
  return NextResponse.redirect(url, { headers: { "cache-control": "private, no-store" } });
}
