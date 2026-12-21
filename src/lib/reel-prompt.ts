import type { Reel } from "@/lib/reels";
import { outlierLabel, shortViews } from "@/lib/reel-format";

// The text the "Copy for AI" button puts on the clipboard: the whole breakdown plus coaching rules,
// so a member can paste it into Claude or ChatGPT and ask how to make it work in their niche.
export function reelPrompt(r: Reel) {
  const list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  const moments = r.moments
    .map((m) => {
      const bits = [`${m.t}: ${m.note}`];
      if (m.onScreen) bits.push(`  On screen: "${m.onScreen}"`);
      if (m.said) bits.push(`  Said: "${m.said}"`);
      return bits.join("\n");
    })
    .join("\n");
  const examples = r.how.examples.map((e) => `- ${e.niche}: "${e.line}"`).join("\n");

  return `I want to make a Reel that uses the same pattern as a viral Reel. Below is a full breakdown of it from Creative Mode. Help me make it work for MY niche.

=== THE REEL ===
"${r.title}" by @${r.creator}
${shortViews(r.views)} views, about ${outlierLabel(r.outlier)} their usual views${r.seconds ? `, ${r.seconds} seconds long` : ""}.
Lane: ${r.lanes.map((l) => l[0].toUpperCase() + l.slice(1)).join(", ")} · Structure: ${r.structure} · Format: ${r.format}
Link: ${r.url}

=== FULL TRANSCRIPT ===
${r.transcript}

=== WHY IT WORKED ===
${r.hit}
${list(r.why)}

=== WHAT THEY DID ===
${list(r.do)}

=== KEY MOMENTS ===
${moments}

=== THE LINE TO COPY ===
${r.how.template}

=== HOW TO MAKE IT YOURS ===
${r.how.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Examples in other niches:
${examples}

=== THE LITTLE THINGS THAT MADE IT WORK ===
${list(r.littleThings)}

=== HOW TO HELP ME ===
- First ask me what my niche is and who I make videos for, unless I already told you below. Ask one question at a time.
- Keep the PATTERN that made this Reel work (the hook shape, the structure, the reason people watched and shared). Do not copy the creator's topic or their words.
- Give me 3 hook options in the same shape as the line to copy, written for my niche. Tell me which one you'd pick and why in one sentence.
- Then write a full script for the best one, about the same length as the original, broken into what I say and what's on screen.
- Add 3 filming notes based on "the little things" above, adapted to my niche.
- Write like a real person talks: short sentences, plain words, no buzzwords, no "X? Y." question-answer lines.
- If my niche makes this pattern a bad fit, tell me honestly and suggest the closest version that would work.

How do I make this work for my niche? My niche is: `;
}
