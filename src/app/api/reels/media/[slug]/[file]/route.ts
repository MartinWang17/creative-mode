import { NextResponse } from "next/server";
import { getViewer } from "@/lib/members";
import { canSeeReels, readMedia } from "@/lib/reels";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", png: "image/png" };

// Frame stills for the Reel library. Same access rule as the library itself.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const viewer = await getViewer();
  if (!canSeeReels(viewer)) return new NextResponse("Not found", { status: 404 });
  const { slug, file } = await params;
  const bytes = await readMedia(slug, file);
  if (!bytes) return new NextResponse("Not found", { status: 404 });
  const ext = file.split(".").pop()!.toLowerCase();
  return new NextResponse(new Uint8Array(bytes), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "private, max-age=86400" },
  });
}
