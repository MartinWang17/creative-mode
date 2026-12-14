"use client";

import { useEffect, useRef, useState } from "react";

// The breakdown fills the page width and the screen height (under the site header).
// "Full screen" hides everything else; Esc exits.
// When the reader reaches the end of the report, the page scrolls to `endTarget` (e.g. the feedback box),
// which otherwise sits below a frame that fills the whole screen.
//
// `storeKey`: the page inside has no storage of its own (see lib/frame-store.ts), so ticked boxes and notes
// are kept here, in the site's localStorage, under this key. They are handed to the frame in its name
// before it loads, and saved again whenever the page inside changes them.
const STORE_PREFIX = "cm-frame:";
const STORE_MAX = 400_000;
export default function BreakdownFrame({
  src,
  title,
  endTarget,
  storeKey,
}: {
  src: string;
  title: string;
  endTarget?: string;
  storeKey?: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  // null until the saved values have been read (in the browser), so the frame never loads without them.
  const [frameName, setFrameName] = useState<string | null>(storeKey ? null : "");
  useEffect(() => {
    if (!storeKey) return;
    let saved: unknown = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORE_PREFIX + storeKey) || "{}");
    } catch {}
    setFrameName(JSON.stringify({ __cm: 1, d: saved && typeof saved === "object" ? saved : {} }));
    const onMsg = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const msg = e.data as { type?: string; d?: unknown } | null;
      if (msg?.type !== "cm-store" || !msg.d || typeof msg.d !== "object") return;
      try {
        const text = JSON.stringify(msg.d);
        if (text.length <= STORE_MAX) localStorage.setItem(STORE_PREFIX + storeKey, text);
      } catch {}
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [storeKey]);
  useEffect(() => {
    if (!endTarget) return;
    let done = false;
    const onMsg = (e: MessageEvent) => {
      if (done || e.source !== ref.current?.contentWindow) return;
      if ((e.data as { type?: string } | null)?.type !== "cm-breakdown-end") return;
      done = true;
      if (document.fullscreenElement) return;
      document.getElementById(endTarget)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [endTarget]);
  const goFull = () => {
    const el = ref.current as (HTMLIFrameElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else el.webkitRequestFullscreen?.();
  };
  return (
    <div className="relative">
      {frameName === null ? (
        <div className="block h-[calc(100dvh-5rem)] w-full border-y-2 border-oak bg-bedrock" />
      ) : (
        <iframe
          ref={ref}
          src={src}
          title={title}
          name={frameName || undefined}
          allowFullScreen
          className="block h-[calc(100dvh-5rem)] w-full border-y-2 border-oak bg-bedrock"
        />
      )}
      <button
        type="button"
        onClick={goFull}
        className="label absolute right-4 top-4 hidden border-2 border-oak bg-bedrock/90 px-3 py-2 text-xs text-chalk/80 hover:text-chalk sm:block"
      >
        Full screen ⤢
      </button>
    </div>
  );
}
