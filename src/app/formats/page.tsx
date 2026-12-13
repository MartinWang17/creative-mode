import type { Metadata } from "next";
import { cartClosed, doorsOpen } from "@/lib/offer";
import Link from "next/link";
import { cookies } from "next/headers";
import LandingFx from "@/components/LandingFx";
import TypeHero from "@/components/TypeHero";
import FormatsLibrary, { type Format } from "@/components/FormatsLibrary";
import formats from "@/data/formats.json";

// The "comment FORMAT" freebie: 100 viral formats. Email goes to Kit (tags launch-list + formats),
// then the library shows right away. A cookie keeps it open for returning visitors.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Viral Reel formats | Creative Mode",
  description: "Proven Reel formats, each with a text hook, how to make it, and the original example. Free.",
};

// Only rendered on the server after sign-up, so the link never ships in the pre-signup page or the JS bundle.
const DRIVE_URL = "https://drive.google.com/drive/folders/19WVcapx-Yh0vEPNYQsEfmUiaB8KGDlK_?usp=sharing";

const NOTES: Record<string, string> = {
  invalid: "That email doesn't look right. Try again?",
  error: "Something went wrong. Try again in a minute.",
};

export default async function FormatsPage({ searchParams }: { searchParams: Promise<{ signup?: string }> }) {
  const { signup } = await searchParams;
  const unlocked = signup === "done" || (await cookies()).get("cm_formats")?.value === "1";
  const note = signup && NOTES[signup] ? NOTES[signup] : null;
  return (
    <div className="cm">
      <div className="wrap topbar">
        <Link className="home" href="/">
          <span className="c">CREATIVE</span> <span className="m">MODE</span>
        </Link>
        <Link className="login label" href="/login">
          Log in
        </Link>
      </div>
      {doorsOpen() && (
        <div className="wrap">
          <a className="sr-doors" href="/creator-breakdown">
            <b>Doors are open until Sunday, Dec 13 at 11:59pm ET.</b> <span>Get a new creator breakdown every week →</span>
          </a>
        </div>
      )}
      {cartClosed() && (
        <div className="wrap">
          <a className="sr-doors" href="/creator-breakdowns-waitlist">
            <b>Doors are closed for now.</b> <span>Join the waitlist for the next launch →</span>
          </a>
        </div>
      )}
      <section className={unlocked ? "wl-hero fm-hero-short" : "wl-hero"}>
        <div className="wrap">
          <p className="label eyebrow">Free resource · {formats.length} viral formats</p>
          <TypeHero
            segments={[
              { text: `${formats.length} Reel formats that ` },
              { text: "already went viral", em: true },
              { text: ". Pick one, make it yours." },
            ]}
          />
          <p className="lead">
            Every format comes with the text hook, a step by step for how to make it in your own niche, and the
            original video so you can see it work.
          </p>
          <div id="signup">
            {unlocked ? (
              <p className="when" style={{ marginTop: 30 }}>
                You&apos;re in. Scroll down and pick one.
              </p>
            ) : (
              <>
                <form action="/api/subscribe" method="post" className="wl-form">
                  <input type="hidden" name="source" value="formats" />
                  <input type="email" name="email" required placeholder="you@email.com" aria-label="Email" />
                  <button type="submit" className="pill label solid">
                    <span className="sq"></span>
                    <span>Send me the formats</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </form>
                {note ? (
                  <p className="wl-note">{note}</p>
                ) : (
                  <p className="wl-note muted">
                    Free. You&apos;ll also hear first when Creator Breakdowns opens. Unsubscribe anytime.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </section>
      {unlocked && (
        <section className="fm" id="library">
          <div className="wrap">
            <div className="fm-drive">
              <a className="pill label solid" href={DRIVE_URL} target="_blank" rel="noopener noreferrer">
                <span className="sq"></span>
                <span>Get the whole library in Google Drive</span>
                <span aria-hidden="true">↗</span>
              </a>
              <p className="muted">Every format with its example video, in one folder.</p>
            </div>
            <FormatsLibrary formats={formats as Format[]} />
          </div>
        </section>
      )}
      <footer>
        <div className="wrap">
          <span>© 2026 Creative Mode</span>
          <span>Example videos belong to their creators and are linked, not copied. Creators featured are not affiliated with or endorsed by Creative Mode.</span>
          <span className="legal">
            <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/refunds">Refunds</a>
          </span>
        </div>
      </footer>
      <LandingFx />
    </div>
  );
}
