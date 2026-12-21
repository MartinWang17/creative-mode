import type { Reel } from "@/lib/reels";
import { outlierLabel, shortDate, shortViews } from "@/lib/reel-format";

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

// One Reel, broken down: frame by frame with the transcript, then DO / WHY / HOW.
// Used by the slide-over panel on /reels and by /reels/[slug]. Image fields must already be URLs (withUrls).
export default function ReelBreakdown({ reel }: { reel: Reel }) {
  return (
    <article>
      <p className="label text-xs text-chalk/72">
        <a href={`https://www.instagram.com/${reel.creator}/`} target="_blank" rel="noreferrer" className="text-birch hover:underline">
          @{reel.creator}
        </a>{" "}
        · {shortDate(reel.posted)}
      </p>
      <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">{reel.title}</h1>
      <p className="mt-4 text-lg text-chalk/90">{reel.hit}</p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="border-2 border-birch p-3">
          <p className="font-display text-4xl leading-none text-birch">{outlierLabel(reel.outlier)}</p>
          <p className="mt-1 text-xs text-chalk/72">their usual views</p>
        </div>
        <div className="border-2 border-oak p-3">
          <p className="font-display text-4xl leading-none">{shortViews(reel.views)}</p>
          <p className="mt-1 text-xs text-chalk/72">views</p>
        </div>
        <div className="border-2 border-oak p-3">
          <p className="font-display text-4xl leading-none">{reel.seconds ? `${reel.seconds}s` : "–"}</p>
          <p className="mt-1 text-xs text-chalk/72">long</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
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

      <a
        href={reel.url}
        target="_blank"
        rel="noreferrer"
        className="label mt-6 inline-block rounded-full border-2 border-birch px-5 py-3 text-xs text-birch hover:bg-birch hover:text-bedrock"
      >
        Watch it first on Instagram ↗
      </a>

      <Section kicker="Frame by frame" title="What happens, second by second">
        <ol className="grid gap-4">
          {reel.frames.map((f, i) => (
            <li key={i} className="grid grid-cols-[96px_1fr] gap-4 border-2 border-oak p-3 sm:grid-cols-[132px_1fr]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.img} alt={`Frame at ${f.t}`} loading="lazy" className="aspect-[9/16] w-full rounded-md border border-oak object-cover" />
              <div className="min-w-0">
                <p className="label text-xs text-birch">{f.t}</p>
                {f.onScreen && (
                  <p className="mt-2 text-sm text-chalk/85">
                    <span className="label mr-2 text-[10px] text-chalk/65">On screen</span>“{f.onScreen}”
                  </p>
                )}
                {f.said && (
                  <p className="mt-2 text-sm italic text-chalk/85">
                    <span className="label mr-2 text-[10px] not-italic text-chalk/65">Said</span>“{f.said}”
                  </p>
                )}
                <p className="mt-3 text-base text-chalk">{f.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section kicker="Do" title="What they did">
        <ul className="grid gap-3">
          {reel.do.map((x, i) => (
            <li key={i} className="border-l-4 border-birch pl-4 text-chalk/90">
              {x}
            </li>
          ))}
        </ul>
      </Section>

      <Section kicker="Why" title="Why it worked">
        <ul className="grid gap-3">
          {reel.why.map((x, i) => (
            <li key={i} className="border-l-4 border-forest pl-4 text-chalk/90">
              {x}
            </li>
          ))}
        </ul>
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

      <details className="mt-12 border-2 border-oak p-4">
        <summary className="label cursor-pointer text-xs text-chalk/80">Show the full transcript</summary>
        <p className="mt-4 whitespace-pre-line text-sm text-chalk/80">{reel.transcript}</p>
      </details>

      <p className="mt-10 text-xs text-chalk/55">
        Creative Mode is not affiliated with @{reel.creator}. We study public Reels to learn why they worked.
      </p>
    </article>
  );
}
