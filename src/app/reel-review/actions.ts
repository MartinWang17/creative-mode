"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/members";
import { cleanReelUrl, inFirstHundred, myReviews } from "@/lib/reel-reviews";
import { createAdminClient } from "@/lib/supabase/server";

// One Reel per annual member. Martin can always send more (for testing).
export async function submitReelReview(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/reel-review");
  const annual = viewer.isAdmin || (viewer.hasAccess && viewer.member?.plan === "annual");
  if (!annual) redirect("/resources");
  if (!viewer.isAdmin && !(await inFirstHundred(viewer.email))) redirect("/resources");

  const url = cleanReelUrl(String(formData.get("reel_url") ?? ""));
  if (!url) redirect("/reel-review?note=link");
  const question = String(formData.get("question") ?? "").trim().slice(0, 2000) || null;

  const { rows, missing } = await myReviews(viewer.email);
  if (missing) redirect("/reel-review?note=error");
  if (rows.length > 0 && !viewer.isAdmin) redirect("/reel-review?note=already");

  const { error } = await createAdminClient()
    .from("reel_reviews")
    .insert({ email: viewer.email, reel_url: url, question });
  if (error) redirect("/reel-review?note=error");
  revalidatePath("/admin");
  redirect("/reel-review?note=sent");
}
