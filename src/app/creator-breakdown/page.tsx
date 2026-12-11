import type { Metadata } from "next";
import LandingFx from "@/components/LandingFx";
import { planButtonHtml } from "@/components/PlanButton";
import { breakdownsHtml } from "@/content/breakdowns-html";
import { breakdownsHtmlV2 } from "@/content/breakdowns-html-v2";
import { cartClosed, offer } from "@/lib/offer";
import { getSettings, launchMemberCount, reelReviewsLeft, REEL_REVIEWS, videoEmbedUrl } from "@/lib/settings";
import { getViewer } from "@/lib/members";

// Rendered per request so the plan buttons switch on by themselves when the cart opens.
export const dynamic = "force-dynamic";

const description =
  "Every week Martin Wang takes one fast-growing creator apart and hands you their strategy. A different niche, style and strategy every week.";

// Kept out of search results until doors open, so the price isn't found before launch.
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Creator Breakdowns | Creative Mode",
    description,
    ...(new Date() < new Date(offer.cartOpens) ? { robots: { index: false, follow: false } } : {}),
  };
}

const WL_NOTES: Record<string, string> = {
  joined: "You're on the list. You'll hear first when doors open again.",
  invalid: "That email doesn't look right. Try again?",
  error: "Something went wrong. Try again in a minute.",
};

// Phones only: a slim Join bar pinned to the bottom once the hero is scrolled away (hidden again at the plans).
const STICKY_JOIN = `<!--open--><div class="mjoin" id="mjoin" aria-hidden="true"><span><b>Doors close Sunday</b><small>30-day guarantee</small></span><a class="pill label solid" href="#pricing" data-scroll><span>Join now</span><span aria-hidden="true">→</span></a></div><!--/open-->`;
const MID_CTA = `<div class="mid-cta"><!--open--><a class="pill label solid" href="#pricing" data-scroll><span class="sq"></span><span>Join now</span><span aria-hidden="true">→</span></a><small>Founding price ends Sunday · 30-day I-Gotchu Guarantee</small><!--/open--><!--closed--><a class="pill label solid" href="#waitlist" data-scroll><span class="sq"></span><span>Join the waitlist</span><span aria-hidden="true">→</span></a><!--/closed--></div>`;

// The page carries both versions of the launch copy; <!--open--> parts show until doors close,
// <!--closed--> parts (waitlist) after.
export default async function CreatorBreakdownPage({
  searchParams,
}: {
  searchParams: Promise<{ waitlist?: string; v?: string }>;
}) {
  const { waitlist, v } = await searchParams;
  const closed = cartClosed();
  const isAdmin = !!(await getViewer())?.isAdmin;
  const settings = await getSettings();
  const note = waitlist && WL_NOTES[waitlist] ? `<p class="wl-note">${WL_NOTES[waitlist]}</p>` : "";
  const left = settings.reelReviewBonus ? await reelReviewsLeft() : 0;
  const review = settings.reelReviewBonus && left > 0;
  const gone = settings.reelReviewBonus && left === 0;
  const pct = Math.round((left / REEL_REVIEWS) * 100);
  // Martin (Dec 9): bar and real "x of 100 left" count are back, card copy is his line. Set to false to hide them again.
  // The bonus copy disappears by itself once all 100 are claimed.
  const SHOW_REVIEW_BAR = true;
  const reviewCard = review
    ? `<div class="review"><p><b>100 more Reel reviews as a bonus 👀</b></p>${SHOW_REVIEW_BAR ? `<div class="left"><div class="bar" role="img" aria-label="${left} of ${REEL_REVIEWS} Reel reviews left"><i style="width:${pct}%"></i></div><span><b>${left}</b> of ${REEL_REVIEWS} left</span></div>` : ""}</div>`
    : gone
      ? `<p class="review gone">All ${REEL_REVIEWS} Reel reviews have been claimed.</p>`
      : "";
  // ?v=2 shows the shorter draft (Martin, Dec 11) so he can compare before it replaces the page.
  const joined = v === "2" ? await launchMemberCount() : 0;
  const html = ((v === "2" ? breakdownsHtmlV2 : breakdownsHtml) + STICKY_JOIN)
    // A Join button after most sections (Martin, Dec 8), so a buyer never has to scroll to find one.
    .replaceAll("%%CTA%%", MID_CTA)
    .replace(closed ? /<!--open-->[\s\S]*?<!--\/open-->/g : /<!--closed-->[\s\S]*?<!--\/closed-->/g, "")
    .replace("%%PLAN_ANNUAL%%", planButtonHtml("annual", true, isAdmin))
    .replace("%%PLAN_MONTHLY%%", planButtonHtml("monthly", false, isAdmin))
    .replace("%%WL_NOTE%%", note)
    .replace(
      "%%REVIEW_ROW%%",
      review ? `<div class="row hot"><span><b>First 100 annual members</b><small>A Reel of yours, reviewed by me before January 1, 2027</small></span>${SHOW_REVIEW_BAR ? `<span>${left} left</span>` : ""}</div>` : "",
    )
    .replace("%%REVIEW_CARD%%", reviewCard)
    // Real count only, and only once it is big enough to be proof.
    .replace("%%MEMBERS%%", joined >= 50 ? `<p class="joined"><b>${joined} creators</b> have joined since doors opened on Dec 8.</p>` : "")
    .replace("%%PROOF%%", proofHtml(settings.proofQuotes, isAdmin))
    .replace("%%VIDEO%%", videoHtml(settings.salesVideoUrl, isAdmin));
  return (
    <div className={v === "2" ? "cm v2" : "cm"}>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <LandingFx deadline={closed ? undefined : offer.cartCloses} />
    </div>
  );
}

// Praise next to the guarantee. Martin adds quotes in Admin (from readers of the free breakdown);
// with none added, visitors see nothing and admins see a placeholder.
function proofHtml(quotes: string[], isAdmin: boolean) {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  if (quotes.length === 0) {
    return isAdmin
      ? `<div class="praise empty"><p class="label eyebrow">Proof slot (only you see this)</p><p>Add quotes from readers of the free breakdown in Admin and they show here.</p></div>`
      : "";
  }
  return `<div class="praise" aria-label="What readers of the free breakdown said"><p class="label eyebrow">From the free breakdown</p>${quotes
    .map((q) => `<blockquote>&ldquo;${esc(q.replace(/^["“]|["”]$/g, ""))}&rdquo;</blockquote>`)
    .join("")}<p class="who">Names hidden for privacy.</p></div>`;
}

// Sales video under the hero. Martin pastes a YouTube or Vimeo link in Admin; with none, admins see a placeholder.
function videoHtml(link: string, isAdmin: boolean) {
  const src = link ? videoEmbedUrl(link) : null;
  if (!src) {
    return isAdmin
      ? `<section class="vid"><div class="wrap"><div class="vid-frame empty"><p class="label">Video slot (only you see this)</p><p>Paste a YouTube or Vimeo link in Admin and it plays here.</p></div></div></section>`
      : "";
  }
  return `<section class="vid"><div class="wrap"><div class="vid-frame"><iframe src="${src}" title="Creator Breakdowns in 3 minutes" loading="lazy" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe></div></div></section>`;
}
