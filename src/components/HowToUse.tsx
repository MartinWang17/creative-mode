// "How to use these breakdowns" (Martin, Dec 27): a light, always-there note at the top of the Library for members.
// Closed by default so it stays one line; tapping it opens the full note.
export default function HowToUse() {
  return (
    <details className="group mt-6 max-w-xl border-l-4 border-birch pl-4">
      <summary className="cursor-pointer list-none text-chalk/90 [&::-webkit-details-marker]:hidden">
        <span className="label text-[11px] text-birch">How to use these</span>
        <span className="mt-2 block">
          Make at least 3 videos with a breakdown before you judge it.{" "}
          <span className="whitespace-nowrap text-birch underline underline-offset-4 group-open:hidden">Read why</span>
        </span>
      </summary>
      <div className="mt-3 space-y-3 text-chalk/85">
        <p>
          Don&apos;t just read a breakdown and move on. Pick one and actually make it. The first video is you learning
          how they do it. By the third you&apos;ll know if you actually like making it.
        </p>
        <p>
          If you like making it, keep going. Every pattern in here is proven to work, so the one you enjoy is the one
          you&apos;ll stick with.
        </p>
        <p>If you don&apos;t like making it, move to the next breakdown and do the same thing.</p>
      </div>
    </details>
  );
}
