"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ReelBreakdown from "@/components/ReelBreakdown";
import type { Reel, ReelCard } from "@/lib/reels";
import { outlierLabel, shortDate, shortViews } from "@/lib/reel-format";

type Lane = { id: string; name: string; blurb: string };

const chip = (on: boolean) =>
  `label rounded-full border-2 px-3 py-2 text-xs transition-colors ${
    on ? "border-birch bg-birch text-bedrock" : "border-oak text-chalk/85 hover:border-birch hover:text-chalk"
  }`;

// The Reel grid with lane / niche / structure / format filters.
// Clicking a card opens the breakdown in a panel over the page (no page load) and gives it its own link.
export default function ReelLibrary({ reels, lanes }: { reels: ReelCard[]; lanes: Lane[] }) {
  const [lane, setLane] = useState<string>("all");
  const [niche, setNiche] = useState<string | null>(null);
  const [structure, setStructure] = useState<string>("");
  const [format, setFormat] = useState<string>("");
  const [open, setOpen] = useState<ReelCard | null>(null);
  const [full, setFull] = useState<Reel | null>(null);
  const [failed, setFailed] = useState(false);

  const inLane = useMemo(() => (lane === "all" ? reels : reels.filter((r) => r.lanes.includes(lane as Reel["lanes"][number]))), [reels, lane]);
  const niches = useMemo(() => [...new Set(inLane.flatMap((r) => r.niches))].sort(), [inLane]);
  const structures = useMemo(() => [...new Set(inLane.map((r) => r.structure))].sort(), [inLane]);
  const formats = useMemo(() => [...new Set(inLane.map((r) => r.format))].sort(), [inLane]);
  const shown = inLane.filter(
    (r) => (!niche || r.niches.includes(niche)) && (!structure || r.structure === structure) && (!format || r.format === format),
  );

  const pickLane = (id: string) => {
    setLane(id);
    setNiche(null);
    setStructure("");
    setFormat("");
  };

  const close = useCallback((fromHistory = false) => {
    setOpen(null);
    setFull(null);
    setFailed(false);
    document.body.style.overflow = "";
    if (!fromHistory && window.location.pathname !== "/reels") window.history.pushState(null, "", "/reels");
  }, []);

  const show = useCallback(async (card: ReelCard, push = true) => {
    setOpen(card);
    setFull(null);
    setFailed(false);
    document.body.style.overflow = "hidden";
    if (push) window.history.pushState(null, "", `/reels/${card.slug}`);
    try {
      const res = await fetch(`/api/reels/${encodeURIComponent(card.slug)}`);
      if (!res.ok) throw new Error(String(res.status));
      setFull((await res.json()) as Reel);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const m = window.location.pathname.match(/^\/reels\/([^/]+)$/);
      const card = m && reels.find((r) => r.slug === decodeURIComponent(m[1]));
      if (card) show(card, false);
      else close(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
    };
  }, [reels, show, close]);

  const current = lanes.find((l) => l.id === lane);

  return (
    <>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button type="button" onClick={() => pickLane("all")} className={`border-2 p-3 text-left sm:p-4 ${lane === "all" ? "border-birch bg-forest" : "border-oak hover:border-birch"}`}>
          <p className="label text-xs text-chalk/72">Everything</p>
          <p className="font-display mt-1 text-3xl leading-none sm:text-4xl">All</p>
        </button>
        {lanes.map((l, i) => (
          <button
            key={l.id}
            type="button"
            onClick={() => pickLane(l.id)}
            className={`border-2 p-3 text-left sm:p-4 ${lane === l.id ? "border-birch bg-forest" : "border-oak hover:border-birch"}`}
          >
            <p className="label text-xs text-chalk/72">Lane {i + 1}</p>
            <p className="font-display mt-1 text-3xl leading-none text-birch sm:text-4xl">{l.name}</p>
          </button>
        ))}
      </div>
      {current && <p className="mt-4 text-chalk/80">{current.blurb}</p>}

      <div className="mt-8">
        <p className="label text-xs text-chalk/72">Your niche</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setNiche(null)} className={chip(!niche)}>
            Any niche
          </button>
          {niches.map((n) => (
            <button key={n} type="button" onClick={() => setNiche(niche === n ? null : n)} className={chip(niche === n)}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <label className="label text-xs text-chalk/72">
          Structure
          <select value={structure} onChange={(e) => setStructure(e.target.value)} className="mt-2 block border-2 border-oak bg-bedrock px-3 py-2 font-sans text-sm normal-case tracking-normal text-chalk">
            <option value="">Any</option>
            {structures.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="label text-xs text-chalk/72">
          Format
          <select value={format} onChange={(e) => setFormat(e.target.value)} className="mt-2 block border-2 border-oak bg-bedrock px-3 py-2 font-sans text-sm normal-case tracking-normal text-chalk">
            <option value="">Any</option>
            {formats.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="label mt-8 text-xs text-chalk/65">
        {shown.length} {shown.length === 1 ? "Reel" : "Reels"}
      </p>
      {shown.length === 0 ? (
        <p className="mt-4 border-2 border-oak px-4 py-3 text-chalk/85">Nothing here yet. Try another niche or lane.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((r) => (
            <li key={r.slug}>
              <a
                href={`/reels/${r.slug}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  show(r);
                }}
                className="group block"
              >
                <div className="relative overflow-hidden rounded-xl border-2 border-oak transition-colors group-hover:border-birch">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.coverUrl} alt="" loading="lazy" className="aspect-[9/16] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  <span className="label absolute left-2 top-2 bg-bedrock/85 px-2 py-1 text-[10px] text-birch">{r.format}</span>
                </div>
                <p className="label mt-3 text-sm text-birch">
                  {outlierLabel(r.outlier)} · {shortViews(r.views)} views
                </p>
                <p className="mt-1 font-sans text-base leading-snug text-chalk">{r.title}</p>
                <p className="mt-1 text-xs text-chalk/65">@{r.creator}</p>
              </a>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={open.title}>
          <button type="button" aria-label="Close" onClick={() => close()} className="absolute inset-0 bg-bedrock/80" />
          <div className="relative h-full w-full max-w-3xl overflow-y-auto border-l-2 border-oak bg-bedrock px-5 pb-16 pt-5 sm:px-10">
            <div className="sticky top-0 z-10 -mx-5 -mt-5 flex items-center justify-between border-b-2 border-oak bg-bedrock px-5 py-4 sm:-mx-10 sm:px-10">
              <p className="label text-xs text-chalk/72">Reel breakdown</p>
              <button type="button" onClick={() => close()} className="label rounded-full border-2 border-oak px-4 py-2 text-xs text-chalk hover:border-birch">
                Close ✕
              </button>
            </div>
            {full ? (
              <div className="mt-6">
                <ReelBreakdown reel={full} />
              </div>
            ) : (
              <div className="mt-6">
                <p className="label text-xs text-chalk/72">
                  @{open.creator} · {shortDate(open.posted)}
                </p>
                <h1 className="font-display mt-3 text-5xl leading-none">{open.title}</h1>
                <p className="mt-4 text-lg text-chalk/85">{open.hit}</p>
                <p className="label mt-8 text-xs text-chalk/65">{failed ? "Couldn't load this one. Try again in a minute." : "Loading the breakdown…"}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
