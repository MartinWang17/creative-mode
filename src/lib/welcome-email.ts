import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { firstHundredEmails } from "@/lib/reel-reviews";
import { getSettings } from "@/lib/settings";

// Welcome email sent once per purchase (checkout.session.completed) through Resend.
// Needs RESEND_API_KEY in Vercel; without it nothing is sent and nothing breaks.
const FROM = "Creative Mode <support@joincreativemode.com>";
const SUBJECT = "you're in 🎉 (start here)";
const LIBRARY = "https://www.joincreativemode.com/library";

function firstName(full: string | null | undefined) {
  const first = (full ?? "").trim().split(/\s+/)[0] ?? "";
  // Only use something that looks like a real name, never an email or a number.
  return /^[\p{L}][\p{L}'’-]{0,29}$/u.test(first) ? first : "friend";
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// reelReview: an annual buyer within the first 100 (Reel review P.S.). Everyone else gets the vote P.S.
export function welcomeEmailContent(name: string, reelReview: boolean) {
  const text = [
    `Hey ${name},`,
    "",
    "You're in. Welcome to Creator Breakdowns.",
    "",
    "Here's how to get your first win this week:",
    "",
    `1. Log in here: ${LIBRARY} (use this same email, we'll send you a login link).`,
    `2. Open "Your First Viral Reel in 7 Days" under Resources and do Day 1 today. It takes 20 minutes.`,
    "3. Read your first breakdown and pick the creator whose style fits you.",
    "",
    "Questions or anything not working? Just reply to this email and I'll get back to you.",
    "",
    "Martin",
    "",
    reelReview
      ? `P.S. You're one of the first 100 annual members, so you get a Reel review from me. Go to "Get your Reel reviewed" once you're logged in and send me the Reel you want me to look at.`
      : "P.S. Vote for the creator you want me to break down next. It's in the Vote tab once you're logged in (one vote a month).",
  ].join("\n");

  const p = 'style="font-size:17px;line-height:1.5;margin:0 0 18px"';
  const li = 'style="margin:0 0 12px"';
  const html = `<div style="background:#121411;padding:40px 20px;font-family:Helvetica,Arial,sans-serif;color:#F2EFE7">
  <div style="max-width:520px;margin:0 auto">
    <p style="font-size:22px;font-weight:800;letter-spacing:1px;margin:0 0 28px">CREATIVE <span style="color:#D6BC8E">MODE</span></p>
    <p ${p}>Hey ${esc(name)},</p>
    <p ${p}>You&rsquo;re in. Welcome to Creator Breakdowns.</p>
    <p ${p}>Here&rsquo;s how to get your first win this week:</p>
    <ol style="font-size:17px;line-height:1.5;margin:0 0 24px;padding-left:22px">
      <li ${li}>Log in here: <a href="${LIBRARY}" style="color:#D6BC8E">${LIBRARY}</a> (use this same email, we&rsquo;ll send you a login link).</li>
      <li ${li}>Open &ldquo;Your First Viral Reel in 7 Days&rdquo; under Resources and do Day 1 today. It takes 20 minutes.</li>
      <li ${li}>Read your first breakdown and pick the creator whose style fits you.</li>
    </ol>
    <a href="${LIBRARY}" style="display:inline-block;background:#D6BC8E;color:#121411;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px;margin:0 0 24px">Log in to start</a>
    <p ${p}>Questions or anything not working? Just reply to this email and I&rsquo;ll get back to you.</p>
    <p ${p}>Martin</p>
    <p style="font-size:15px;line-height:1.5;color:#A9A598;margin:24px 0 0">${
      reelReview
        ? "P.S. You&rsquo;re one of the first 100 annual members, so you get a Reel review from me. Go to &ldquo;Get your Reel reviewed&rdquo; once you&rsquo;re logged in and send me the Reel you want me to look at."
        : "P.S. Vote for the creator you want me to break down next. It&rsquo;s in the Vote tab once you&rsquo;re logged in (one vote a month)."
    }</p>
  </div>
</div>`;
  return { text, html };
}

export async function sendWelcomeEmail(session: Stripe.Checkout.Session) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = session.customer_details?.email;
  if (!to || typeof session.subscription !== "string") return;

  const sub = await getStripe().subscriptions.retrieve(session.subscription);
  const item = sub.items.data[0];
  const annual = (item?.price.metadata.plan ?? (item?.price.recurring?.interval === "year" ? "annual" : "monthly")) === "annual";
  // Same "first 100" rule as Admin and the Reel review page: the oldest 100 annual members since doors opened.
  // This buyer is already saved (the webhook syncs the membership first), so they're in the list if they made it.
  let reelReview = false;
  if (annual) {
    try {
      const [settings, first] = await Promise.all([getSettings(), firstHundredEmails()]);
      reelReview = settings.reelReviewBonus && first.has(to.toLowerCase());
    } catch {
      reelReview = false;
    }
  }
  const { text, html } = welcomeEmailContent(firstName(session.customer_details?.name), reelReview);

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Same checkout session = same email, so a webhook retry never sends it twice.
      "Idempotency-Key": `welcome-${session.id}`,
    },
    body: JSON.stringify({ from: FROM, to, reply_to: "support@joincreativemode.com", subject: SUBJECT, text, html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
