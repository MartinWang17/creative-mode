import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getViewer } from "@/lib/members";
import { offer } from "@/lib/offer";
import { getStripe } from "@/lib/stripe";
import { sendWelcomeEmail } from "@/lib/welcome-email";

// Admin > "Send missed welcome emails". Sends the welcome email to every live buyer since checkout opened
// who still has access and hasn't had it yet (subscription metadata welcome_sent). Safe to press again:
// anyone already sent is skipped.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ACCESS = ["active", "trialing", "past_due"];

export async function POST() {
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return NextResponse.json({ error: "admins only" }, { status: 403 });
  if (!process.env.RESEND_API_KEY) return page("RESEND_API_KEY is not set in Vercel, so nothing was sent.");

  const deadline = Date.now() + 240_000;
  const since = Math.floor(new Date(offer.checkoutOpens).getTime() / 1000) - 3600;
  let sent = 0;
  let already = 0;
  let unfinished = 0;
  const failed: string[] = [];
  const seen = new Set<string>();
  try {
    const sessions: Stripe.Checkout.Session[] = [];
    for await (const s of getStripe().checkout.sessions.list({
      created: { gte: since },
      status: "complete",
      limit: 100,
      expand: ["data.subscription"],
    })) {
      sessions.push(s);
    }
    sessions.sort((a, b) => a.created - b.created);
    for (const s of sessions) {
      const sub = s.subscription as Stripe.Subscription | null;
      const email = s.customer_details?.email?.toLowerCase();
      if (!s.livemode || !sub || typeof sub === "string" || !email) continue;
      if (!ACCESS.includes(sub.status)) continue;
      if (sub.metadata?.welcome_sent || seen.has(email)) {
        already++;
        seen.add(email);
        continue;
      }
      seen.add(email);
      if (Date.now() > deadline) {
        unfinished++;
        continue;
      }
      try {
        if (await sendWelcomeEmail(s)) sent++;
      } catch (err) {
        console.error("welcome backfill failed", s.id, err);
        failed.push(email);
      }
      await new Promise((r) => setTimeout(r, 600)); // Resend allows a few emails a second
    }
  } catch (err) {
    console.error("welcome backfill crashed", err);
    return page(`Sent ${sent} so far, then something went wrong. Press the button again in a minute (nobody gets it twice).`, String(err).slice(0, 300));
  }
  return page(
    sent ? `Sent the welcome email to ${sent} buyer${sent === 1 ? "" : "s"}.` : "Nobody was missing the welcome email.",
    already ? `${already} already had it (skipped).` : "",
    failed.length ? `Couldn't send to ${failed.length}: ${failed.join(", ")}. Press the button again in a minute.` : "",
    unfinished ? `Ran out of time with ${unfinished} left. Press the button again to finish.` : "",
  );
}

function page(...lines: string[]) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Welcome emails</title>
<body style="background:#121411;color:#F2EFE7;font:18px/1.5 system-ui,sans-serif;padding:48px 20px;max-width:640px;margin:auto">
<h1 style="font-size:28px">Welcome emails</h1>${lines.filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("")}
<p><a href="/admin" style="color:#D6BC8E">Back to Admin</a></p></body>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
