import { NextResponse } from "next/server";
import { getViewer } from "@/lib/members";
import { hasKit, reconcileBuyersInKit } from "@/lib/kit";
import { allBuyerStates } from "@/lib/stripe";

// Admin > "Fix buyer tags in Kit". Checks every live Stripe buyer against their Kit buyer tags and fixes
// any difference. Safe to press as often as you like: when everything already matches it changes nothing.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return NextResponse.json({ error: "admins only" }, { status: 403 });
  if (!hasKit()) return page("KIT_API_KEY is not set in Vercel, so nothing could be checked.");
  try {
    const started = Date.now();
    const states = await allBuyerStates();
    const r = await reconcileBuyersInKit(states, started + 240_000);
    const lines = [
      `Checked ${r.checked} buyer${r.checked === 1 ? "" : "s"} from Stripe.`,
      r.fixedPeople ? `Fixed tags for ${r.fixedPeople} (${r.changes} tag change${r.changes === 1 ? "" : "s"}).` : "Everyone's tags already matched. Nothing to fix.",
      r.failed.length ? `Couldn't fix ${r.failed.length} (Kit errors). Press the button again in a minute.` : "",
      r.unfinished ? `Ran out of time with ${r.unfinished} left. Press the button again to finish.` : "",
      r.strays ? `${r.strays} people have buyer-active in Kit but no live Stripe subscription (left alone; maybe tagged by hand).` : "",
    ].filter(Boolean);
    return page(...lines);
  } catch (err) {
    console.error("kit buyer reconcile failed", err);
    return page("Something went wrong talking to Stripe or Kit. Press the button again in a minute.", String(err).slice(0, 300));
  }
}

function page(...lines: string[]) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Buyer tags</title>
<body style="background:#121411;color:#F2EFE7;font:18px/1.5 system-ui,sans-serif;padding:48px 20px;max-width:640px;margin:auto">
<h1 style="font-size:28px">Buyer tags in Kit</h1>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
<p><a href="/admin" style="color:#D6BC8E">Back to Admin</a></p></body>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
