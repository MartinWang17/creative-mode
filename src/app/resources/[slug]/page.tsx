import { joinHref } from "@/lib/offer";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { hasSupabase } from "@/lib/env";
import { getViewer } from "@/lib/members";
import BreakdownFrame from "@/components/BreakdownFrame";
import { canOpen, getResource, parseLinks, isHtmlFile, isVideoFile, signedUrl, visible } from "@/lib/resources";

export const dynamic = "force-dynamic";

// One resource: a video plays here, a file downloads, an outside link opens in a new tab.
export default async function ResourcePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!hasSupabase()) notFound();
  const r = await getResource(slug);
  const viewer = await getViewer();
  if (!r || !visible(r, viewer)) notFound();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/resources/${slug}`)}`);
  if (!canOpen(r, viewer)) redirect(viewer.hasAccess ? "/account" : joinHref());

  const links = parseLinks(r.link);
  const videos = links.filter((l) => l.embed);
  const outside = links.filter((l) => !l.embed);
  const video = isVideoFile(r.storage_path) ? await signedUrl(r.storage_path, 60 * 60 * 3) : null;
  const fileName = r.storage_path?.split("/").pop() ?? null;
  const page = isHtmlFile(r.storage_path);

  return (
    <Shell viewer={viewer}>
      <div className="pt-4">
        <Link href="/resources" className="label text-sm text-chalk/72 hover:text-chalk">
          ← Resources
        </Link>
      </div>
      <div className="mt-8 max-w-3xl">
        <p className="label text-sm text-birch">{r.annual_only ? "Annual members" : "All members"}</p>
        <h1 className="font-display mt-3 text-5xl leading-none sm:text-6xl">{r.title}</h1>
        {r.blurb && <p className="mt-4 text-chalk/85">{r.blurb}</p>}
      </div>

      {videos.map((v, n) => (
        <div key={v.url} className={n === 0 ? "mt-8" : "mt-12"}>
          {v.title && <h2 className="font-display mb-3 text-3xl leading-none sm:text-4xl">{v.title}</h2>}
          <iframe
            src={v.embed!}
            title={v.title ?? r.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="aspect-video w-full max-w-4xl border-2 border-oak bg-bedrock"
          />
        </div>
      ))}
      {video && (
        <video src={video} controls playsInline className="mt-8 aspect-video w-full max-w-4xl border-2 border-oak bg-bedrock" />
      )}

      <div className="mt-8 flex flex-wrap gap-4">
        {r.storage_path && !video && !page && (
          <a
            href={`/api/resources/${r.slug}`}
            className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
          >
            Download{fileName ? ` ${fileName.replace(/^[\w-]+-\d+-/, "")}` : ""}
          </a>
        )}
        {outside.map((l) => (
          <a
            key={l.url}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="label rounded-full border-2 border-birch bg-birch px-6 py-4 text-sm text-bedrock hover:bg-chalk"
          >
            {l.title ?? "Open"} →
          </a>
        ))}
      </div>
      {page && (
        <div className="-mx-6 mt-10 sm:mx-0">
          <BreakdownFrame src={`/api/resources/${r.slug}?view=1`} title={r.title} storeKey={`resource:${r.slug}`} />
        </div>
      )}
    </Shell>
  );
}
