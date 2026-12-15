import Shell from "@/components/Shell";

// Shown the instant a member clicks a tab, while the real page is fetched. Same header, grey blocks where
// the content will be, so the click visibly "took" straight away.
export default function PageLoading() {
  return (
    <Shell pending>
      <div className="animate-pulse pt-10" aria-busy="true" aria-label="Loading">
        <div className="h-4 w-28 bg-oak/40" />
        <div className="mt-4 h-14 w-2/3 max-w-md bg-chalk/10" />
        <div className="mt-6 h-4 w-full max-w-xl bg-chalk/10" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 border-2 border-oak/40 bg-chalk/5" />
          ))}
        </div>
      </div>
    </Shell>
  );
}
