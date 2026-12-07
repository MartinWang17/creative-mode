import { requireAdmin } from "@/lib/members";
import { allReviews, firstHundredEmails } from "@/lib/reel-reviews";

// Download every Reel review request as a CSV (linked from the admin dashboard).
export async function GET() {
  await requireAdmin();
  const [{ rows }, first] = await Promise.all([allReviews(), firstHundredEmails()]);
  const q = (s: string | null) => `"${(s ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [q(r.email), q(r.reel_url), q(r.question), r.status, first.has(r.email) ? "yes" : "no", r.created_at, r.done_at ?? ""].join(","),
  );
  return new Response(["email,reel_url,question,status,first_100,sent_at,done_at", ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="reel-reviews.csv"',
    },
  });
}
