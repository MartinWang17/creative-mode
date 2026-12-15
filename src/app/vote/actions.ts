"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/members";
import { cleanHandle, currentMonth } from "@/lib/votes";
import { createAdminClient } from "@/lib/supabase/server";
import { REQUESTS_SLUG } from "@/lib/feedback";

// Saves (or replaces) this member's vote for the current month. One row per email per month.
export async function castVote(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/vote");
  if (!viewer.hasAccess) redirect("/vote");
  const handle = cleanHandle(String(formData.get("handle") ?? ""));
  if (!handle) redirect("/vote?note=handle");
  const now = new Date().toISOString();
  const { error } = await createAdminClient()
    .from("creator_votes")
    .upsert({ email: viewer.email, month: currentMonth(), handle, updated_at: now }, { onConflict: "email,month" });
  if (error) redirect("/vote?note=error");
  revalidatePath("/admin/votes");
  redirect("/vote?note=saved");
}

export async function removeVote() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/vote");
  const { error } = await createAdminClient()
    .from("creator_votes")
    .delete()
    .eq("email", viewer.email)
    .eq("month", currentMonth());
  if (error) redirect("/vote?note=error");
  revalidatePath("/admin/votes");
  redirect("/vote?note=removed");
}

// "What do you want more of?": a private note to Martin. Members can send as many as they like.
export async function sendRequest(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/vote");
  if (!viewer.hasAccess) redirect("/vote");
  const answer = String(formData.get("answer") ?? "").trim().slice(0, 4000);
  if (!answer) redirect("/vote?note=empty#more");
  const { error } = await createAdminClient()
    .from("breakdown_feedback")
    .insert({ slug: REQUESTS_SLUG, rating: null, answer, email: viewer.email });
  if (error) redirect("/vote?note=error#more");
  revalidatePath("/admin");
  redirect("/vote?note=sent#more");
}
