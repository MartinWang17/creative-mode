import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";

// Welcome email sent once per purchase (checkout.session.completed) through Resend.
// Needs RESEND_API_KEY in Vercel; without it nothing is sent and nothing breaks.
const FROM = "Creative Mode <support@joincreativemode.com>";
const SUBJECT = "you're in 🎉 (start here)";
const LIBRARY = "https://www.joincreativemode.com/library";
const IG = "https://instagram.com/martinwang.mp4";
// "Post this on your story" ask (Martin, Dec 8). Drop REPOST if he stops promising reposts.
const STORY_ASK = "If you're excited to be in, open your library, screenshot it and post it on your story tagging @martinwang.mp4.";
const REPOST = "I'll repost as many as I can to my 500k followers, so it's free exposure for you too.";

function firstName(full: string | null | undefined) {
  const first = (full ?? "").trim().split(/\s+/)[0] ?? "";
  // Only use something that looks like a real name, never an email or a number.
  return /^[\p{L}][\p{L}'’-]{0,29}$/u.test(first) ? first : "friend";
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Same email for every buyer, monthly or annual.
export function welcomeEmailContent(name: string) {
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
    "One rule: make at least 3 videos with a breakdown before you judge it. The first one is you learning how they do it. By the third you'll know if you actually like making it. If you do, keep going, because every pattern in here is proven to work.",
    "",
    "One favour 🙏",
    `${STORY_ASK.replace("open your library", `open your library (${LIBRARY})`)} ${REPOST}`,
    "",
    "Questions or anything not working? Just reply to this email and I'll get back to you.",
    "",
    "Martin",
    "",
    "P.S. Vote for the creator you want me to break down next. It's in the Vote tab once you're logged in (one vote a month).",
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
    <p ${p}><b style="color:#D6BC8E">One rule:</b> make at least 3 videos with a breakdown before you judge it. The first one is you learning how they do it. By the third you&rsquo;ll know if you actually like making it. If you do, keep going, because every pattern in here is proven to work.</p>
    <a href="${LIBRARY}" style="display:inline-block;background:#D6BC8E;color:#121411;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px;margin:0 0 24px">Log in to start</a>
    <div style="border:2px solid #1F4A33;background:#1F4A33;padding:18px 20px;margin:0 0 24px">
      <p style="font-size:17px;line-height:1.5;margin:0 0 8px;font-weight:700;color:#D6BC8E">One favour 🙏</p>
      <p style="font-size:17px;line-height:1.5;margin:0">${esc(STORY_ASK).replace("open your library", `open your <a href="${LIBRARY}" style="color:#D6BC8E">library</a>`).replace("@martinwang.mp4", `<a href="${IG}" style="color:#D6BC8E">@martinwang.mp4</a>`).replace(/'/g, "&rsquo;")} ${esc(REPOST).replace(/'/g, "&rsquo;")}</p>
    </div>
    <p ${p}>Questions or anything not working? Just reply to this email and I&rsquo;ll get back to you.</p>
    <p ${p}>Martin</p>
    <p style="font-size:15px;line-height:1.5;color:#A9A598;margin:24px 0 0">P.S. Vote for the creator you want me to break down next. It&rsquo;s in the Vote tab once you&rsquo;re logged in (one vote a month).</p>
  </div>
</div>`;
  return { text, html };
}

// Returns true when an email went out. Marks the subscription (metadata welcome_sent) so the Admin
// "send missed welcome emails" button never sends anyone a second copy.
export async function sendWelcomeEmail(session: Stripe.Checkout.Session): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const to = session.customer_details?.email;
  const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!to || !subId) return false;

  const { text, html } = welcomeEmailContent(firstName(session.customer_details?.name));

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
  try {
    await getStripe().subscriptions.update(subId, { metadata: { welcome_sent: new Date().toISOString() } });
  } catch (err) {
    console.error("could not mark welcome_sent", subId, err);
  }
  return true;
}
