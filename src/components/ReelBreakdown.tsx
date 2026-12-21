"use client";

import { useRef, useState } from "react";
import type { Reel } from "@/lib/reels";
import { outlierLabel, shortDate, shortViews } from "@/lib/reel-format";
import ReelAiButton from "@/components/ReelAiButton";

const LANE_NAMES: Record<string, string> = { visual: "Visual", verbal: "Verbal", product: "Product" };

function Section({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <p className="label text-xs text-birch">{kicker}</p>
      <h2 className="font-display mt-2 text-4xl leading-none sm:text-5xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

// One Reel: watch it first, then see why it worked (WHY / DO / key moments / HOW).
// The breakdown opens when the video ends, or when they tap the button.
// Used by the slide-over panel on /reels and by /reels/[slug]. File fields must already be URLs (withUrls).
export default function ReelBreakdown({ reel }: { reel: Reel }) {
  const video = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);

  const jump = (at: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = at;
    v.play().catch(() => {});
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <article>
      <p className="label text-xs text-chalk/72">
        <a href={`https://www.instagram.com/${reel.creator}/`} target="_blank" rel="noreferrer" className="text-birch hover:underline">
          @{reel.creator}
        </a>{" "}
        · {shortDate(reel.posted)} · {shortViews(reel.views)} views · {outlierLabel(reel.outlier)} their usual
      </p>
      <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">{reel.title}</h1>

      <div className="mt-6 border-2 border-birch bg-forest p-4 sm:p-5">
        <p className="label text-xs text-birch">Step 1 · Watch it first{reel.seconds ? ` (${reel.seconds}s)` : ""}</p>
        <p className="mt-1 text-sm text-chalk/85">
          Before you read anything, watch it and ask yourself why it got {shortViews(reel.views)} views. Then check your answer below.
        </p>
      </div>
      <video
        ref={video}
        src={reel.video}
        poster={reel.cover}
        controls
        playsInline
        preload="metadata"
        onEnded={() => setOpen(true)}
        className="mx-auto mt-4 block max-h-[75vh] w-full max-w-sm rounded-xl border-2 border-oak bg-black"
      />

      {!open ? (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
          >
            I watched it. Show me why it worked →
          </button>
          <p className="mt-3 text-xs text-chalk/65">The breakdown also opens by itself when the video ends.</p>
        </div>
      ) : (
        <>
          <section className="mt-12">
            <p className="label text-xs text-birch">Step 2 · Why it worked</p>
            <p className="font-display mt-2 text-3xl leading-tight sm:text-4xl">{reel.hit}</p>
            <ul className="mt-6 grid gap-3">
              {reel.why.map((x, i) => (
                <li key={i} className="border-l-4 border-birch pl-4 text-chalk/90">
                  {x}
                </li>
              ))}
            </ul>
          </section>

          <Section kicker="Do" title="What they did">
            <ul className="grid gap-3">
              {reel.do.map((x, i) => (
                <li key={i} className="border-l-4 border-forest pl-4 text-chalk/90">
                  {x}
                </li>
              ))}
            </ul>
          </Section>

          <Section kicker="Key moments" title="Tap a time to jump there">
            <ol className="grid gap-3">
              {reel.moments.map((m, i) => (
                <li key={i} className="grid grid-cols-[64px_1fr] gap-4 border-2 border-oak p-3">
                  <button
                    type="button"
                    onClick={() => jump(m.at)}
                    className="label self-start rounded-full border-2 border-birch px-2 py-2 text-xs text-birch hover:bg-birch hover:text-bedrock"
                    aria-label={`Jump to ${m.t}`}
                  >
                    ▶ {m.t}
                  </button>
                  <div className="min-w-0">
                    <p className="text-base text-chalk">{m.note}</p>
                    {m.onScreen && (
                      <p className="mt-2 text-sm text-chalk/72">
                        <span className="label mr-2 text-[10px] text-chalk/65">On screen</span>“{m.onScreen}”
                      </p>
                    )}
                    {m.said && (
                      <p className="mt-1 text-sm italic text-chalk/72">
                        <span className="label mr-2 text-[10px] not-italic text-chalk/65">Said</span>“{m.said}”
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section kicker="How" title="Make it yours">
            <div className="border-2 border-birch bg-forest p-5">
              <p className="label text-xs text-birch">Copy this line</p>
              <p className="mt-2 text-xl text-chalk">{reel.how.template}</p>
            </div>
            <ol className="mt-6 grid gap-3">
              {reel.how.steps.map((s, i) => (
                <li key={i} className="flex gap-4">
                  <span className="font-display text-3xl leading-none text-birch">{i + 1}</span>
                  <span className="pt-1 text-chalk/90">{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {reel.how.examples.map((e, i) => (
                <div key={i} className="border-2 border-oak p-4">
                  <p className="label text-xs text-birch">{e.niche}</p>
                  <p className="mt-2 text-chalk/90">“{e.line}”</p>
                </div>
              ))}
            </div>
          </Section>

          <Section kicker="The little things" title="Small details that made it work">
            <ul className="grid gap-3">
              {reel.littleThings.map((x, i) => (
                <li key={i} className="flex gap-3 text-chalk/90">
                  <span className="text-birch">■</span>
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </Section>

          <div className="mt-12 flex flex-wrap gap-2">
            {reel.lanes.map((l) => (
              <span key={l} className="label bg-birch px-2 py-1 text-xs text-bedrock">
                {LANE_NAMES[l] ?? l}
              </span>
            ))}
            <span className="label bg-forest px-2 py-1 text-xs text-birch">{reel.structure}</span>
            <span className="label border border-birch px-2 py-1 text-xs text-birch">{reel.format}</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="label mr-1 text-xs text-chalk/65">Works for</span>
            {reel.niches.map((n) => (
              <span key={n} className="label border border-oak px-2 py-1 text-xs text-chalk/80">
                {n}
              </span>
            ))}
          </div>

          <details className="mt-8 border-2 border-oak p-4">
            <summary className="label cursor-pointer text-xs text-chalk/80">Show the full transcript</summary>
            <p className="mt-4 whitespace-pre-line text-sm text-chalk/80">{reel.transcript}</p>
          </details>

          <ReelAiButton reel={reel} />

          <p className="mt-10 text-xs text-chalk/55">
            Creative Mode is not affiliated with @{reel.creator}. We study public Reels to learn why they worked.{" "}
            <a href={reel.url} target="_blank" rel="noreferrer" className="underline">
              Original Reel ↗
            </a>
          </p>
        </>
      )}
    </article>
  );
}
