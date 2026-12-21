import { promises as fs } from "fs";
import path from "path";

// The Reel library: single Reels broken down frame by frame, sorted by content lane.
// Each Reel lives in content/reels/<slug>/ as reel.json plus its frame stills, so adding one is just adding a folder.
// Lanes, structures and formats come from Martin's "Find Your Content Lane" sheet.

export { canSeeReels, REELS_OPEN_TO_MEMBERS } from "@/lib/reels-access";

export const LANES = [
  { id: "visual", name: "Visual", blurb: "Niches people learn by watching. They have to see it to get it." },
  { id: "verbal", name: "Verbal", blurb: "Niches people learn by listening. The value is in what you say." },
  { id: "product", name: "Product", blurb: "Niches people need to see and hear about before they buy." },
] as const;

export type LaneId = (typeof LANES)[number]["id"];

export type ReelFrame = {
  t: string; // "0:03"
  img: string; // file name in the Reel's folder
  said?: string; // what's said over this moment (transcript)
  onScreen?: string; // text on screen
  note: string; // what's happening and why it matters
};

export type Reel = {
  slug: string;
  creator: string; // handle, no @
  url: string; // the Reel on Instagram
  posted: string; // YYYY-MM-DD
  views: number;
  outlier: number; // views / the creator's usual views
  seconds?: number;
  title: string; // short card headline
  hit: string; // one line on why it hit (card + panel)
  lanes: LaneId[];
  niches: string[];
  structure: string;
  format: string;
  cover: string; // file name of the card still
  frames: ReelFrame[];
  transcript: string;
  do: string[]; // what they did
  why: string[]; // why it worked
  how: {
    template: string; // the fill-in line to copy
    steps: string[];
    examples: { niche: string; line: string }[];
  };
  littleThings: string[]; // the small details that made it work
};

export type ReelCard = Pick<
  Reel,
  "slug" | "creator" | "posted" | "views" | "outlier" | "title" | "hit" | "lanes" | "niches" | "structure" | "format"
> & { coverUrl: string };

const ROOT = path.join(process.cwd(), "content", "reels");
const SAFE = /^[a-z0-9][a-z0-9_-]{0,80}$/i;
const SAFE_FILE = /^[a-z0-9][a-z0-9_.-]{0,80}\.(jpg|jpeg|webp|png)$/i;

export function mediaUrl(slug: string, file: string) {
  return `/api/reels/media/${encodeURIComponent(slug)}/${encodeURIComponent(file)}`;
}

export async function getReel(slug: string): Promise<Reel | null> {
  if (!SAFE.test(slug)) return null;
  try {
    const raw = await fs.readFile(path.join(ROOT, slug, "reel.json"), "utf8");
    return { ...(JSON.parse(raw) as Reel), slug };
  } catch {
    return null;
  }
}

// Biggest outliers first.
export async function listReels(): Promise<ReelCard[]> {
  let dirs: string[] = [];
  try {
    dirs = (await fs.readdir(ROOT, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  } catch {
    return [];
  }
  const reels = (await Promise.all(dirs.map(getReel))).filter((r): r is Reel => !!r);
  return reels
    .sort((a, b) => b.outlier - a.outlier)
    .map((r) => ({
      slug: r.slug,
      creator: r.creator,
      posted: r.posted,
      views: r.views,
      outlier: r.outlier,
      title: r.title,
      hit: r.hit,
      lanes: r.lanes,
      niches: r.niches,
      structure: r.structure,
      format: r.format,
      coverUrl: mediaUrl(r.slug, r.cover),
    }));
}

export async function readMedia(slug: string, file: string) {
  if (!SAFE.test(slug) || !SAFE_FILE.test(file)) return null;
  try {
    return await fs.readFile(path.join(ROOT, slug, file));
  } catch {
    return null;
  }
}

// The same Reel with image names turned into URLs, for the page and the slide-over panel.
export function withUrls(reel: Reel): Reel {
  return {
    ...reel,
    cover: mediaUrl(reel.slug, reel.cover),
    frames: reel.frames.map((f) => ({ ...f, img: mediaUrl(reel.slug, f.img) })),
  };
}
