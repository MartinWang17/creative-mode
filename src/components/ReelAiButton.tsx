"use client";

import { useState } from "react";
import type { Reel } from "@/lib/reels";
import { reelPrompt } from "@/lib/reel-prompt";

// "Copy for AI": puts the full breakdown + coaching rules on the clipboard for Claude / ChatGPT.
export default function ReelAiButton({ reel }: { reel: Reel }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const [shown, setShown] = useState(false);
  const text = reelPrompt(reel);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
      setShown(true);
    }
  };

  return (
    <section className="mt-12 border-2 border-birch bg-forest p-5 sm:p-6">
      <p className="label text-xs text-birch">Make it yours with AI</p>
      <h2 className="font-display mt-2 text-4xl leading-none">Ask AI how to do this in your niche</h2>
      <p className="mt-3 text-chalk/90">
        This copies the whole breakdown (transcript, why it worked, the line to copy, the little things) plus instructions. Paste it into
        Claude or ChatGPT, then type your niche at the end.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copy}
          className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
        >
          {state === "copied" ? "Copied ✓" : "Copy for AI"}
        </button>
        <a
          href="https://claude.ai/new"
          target="_blank"
          rel="noreferrer"
          className="label rounded-full border-2 border-birch px-5 py-4 text-xs text-birch hover:bg-birch hover:text-bedrock"
        >
          Open Claude ↗
        </a>
        <a
          href="https://chatgpt.com/"
          target="_blank"
          rel="noreferrer"
          className="label rounded-full border-2 border-chalk/40 px-5 py-4 text-xs text-chalk/85 hover:border-birch"
        >
          Open ChatGPT ↗
        </a>
      </div>
      {state === "copied" && <p className="mt-3 text-sm text-birch">Copied. Paste it into the chat and add your niche at the end.</p>}
      {state === "failed" && <p className="mt-3 text-sm text-chalk/85">Your browser blocked copying. Select the text below and copy it.</p>}
      <button type="button" onClick={() => setShown((s) => !s)} className="label mt-4 block text-xs text-chalk/72 hover:text-chalk">
        {shown ? "Hide the text" : "See what gets copied"}
      </button>
      {shown && (
        <textarea
          readOnly
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-3 h-64 w-full border-2 border-oak bg-bedrock p-3 font-sans text-xs text-chalk/85"
        />
      )}
    </section>
  );
}
