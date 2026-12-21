import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import { getViewer } from "@/lib/members";
import { canSeeReels, mediaPath } from "@/lib/reels";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
  mp4: "video/mp4",
};

// Vercel caps a function response at 4.5 MB, so videos go out in slices (browsers ask with Range anyway).
const MAX_SLICE = 3 * 1024 * 1024;

// Covers and videos for the Reel library. Same access rule as the library itself.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const viewer = await getViewer();
  if (!canSeeReels(viewer)) return new NextResponse("Not found", { status: 404 });
  const { slug, file } = await params;
  const full = mediaPath(slug, file);
  if (!full) return new NextResponse("Not found", { status: 404 });
  let size: number;
  try {
    size = (await fs.stat(full)).size;
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
  const type = TYPES[file.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";
  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "private, max-age=86400" };

  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  const isVideo = type === "video/mp4";
  if (!range && !(isVideo && size > MAX_SLICE)) {
    return new NextResponse(new Uint8Array(await fs.readFile(full)), { headers: { ...headers, "Content-Length": String(size) } });
  }

  let start = range?.[1] ? Number(range[1]) : 0;
  let end = range?.[2] ? Number(range[2]) : size - 1;
  if (range && !range[1] && range[2]) {
    // "bytes=-N": the last N bytes
    start = Math.max(0, size - Number(range[2]));
    end = size - 1;
  }
  if (start >= size || start > end) {
    return new NextResponse(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  }
  end = Math.min(end, size - 1, start + MAX_SLICE - 1);

  const handle = await fs.open(full, "r");
  try {
    const buf = new Uint8Array(end - start + 1);
    await handle.read(buf, 0, buf.length, start);
    return new NextResponse(buf, {
      status: 206,
      headers: { ...headers, "Content-Length": String(buf.length), "Content-Range": `bytes ${start}-${end}/${size}` },
    });
  } finally {
    await handle.close();
  }
}
