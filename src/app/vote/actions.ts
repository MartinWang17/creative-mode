"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/members";
import { cleanHandle, currentMonth } from "@/lib/votes";
import { createAdminClient } from "@/lib/supabase/server";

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
