import { NextResponse, type NextRequest } from "next/server";
import { hasScrapeCreators, runDailyCheck } from "@/lib/instagram";
import { offer } from "@/lib/offer";

// Vercel runs this once a day (vercel.json). It checks every buyer's Instagram and emails Martin
// when someone is popping off. Vercel sends CRON_SECRET as a Bearer token; anyone else gets a 401.
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!hasScrapeCreators()) return NextResponse.json({ error: "SCRAPECREATORS_API_KEY missing" }, { status: 500 });
  const result = await runDailyCheck();
  if (result.popping.length && process.env.RESEND_API_KEY) {
    const fmt = (n: number | null) => (n == null ? "?" : n.toLocaleString("en-US"));
    const lines = result.popping.map(
      (p) => `@${p.handle}: ${fmt(p.best_views)} views (${p.ratio ?? "?"}x their usual), ${fmt(p.followers)} followers\n${p.best_url ?? ""}`,
    );
    const text = [
      `${result.popping.length} member${result.popping.length === 1 ? " has" : "s have"} a big Reel right now. Not a win yet: it only counts if the Reel used a breakdown pattern (Monday's check tells you).`,
      "",
      ...lines.flatMap((l) => [l, ""]),
      "Full list: https://www.joincreativemode.com/admin/instagram",
      "",
      "Only promote Reels that used a breakdown, and ask before you share anyone's results.",
    ].join("\n");
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Creative Mode <support@joincreativemode.com>",
        to: offer.contactEmail,
        subject: `📈 ${result.popping.length} member${result.popping.length === 1 ? "" : "s"} with a big Reel (check the pattern)`,
        text,
      }),
    }).catch((err) => console.error("tracker email failed", err));
  }
  return NextResponse.json({ checked: result.checked, due: result.due, popping: result.popping.length });
}
