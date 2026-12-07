"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/members";
import { createAdminClient } from "@/lib/supabase/server";

export async function markReelReview(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const done = formData.get("done") === "true";
  await createAdminClient()
    .from("reel_reviews")
    .update({ status: done ? "done" : "waiting", done_at: done ? new Date().toISOString() : null })
    .eq("id", id);
  revalidatePath("/admin");
}
