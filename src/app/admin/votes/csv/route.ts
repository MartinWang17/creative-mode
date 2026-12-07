import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/members";
import { currentMonth, isMonth, voteTally } from "@/lib/votes";

// Every vote for one month as a CSV (email, handle, when), for Admin only.
export async function GET(request: NextRequest) {
  await requireAdmin();
  const asked = request.nextUrl.searchParams.get("month");
  const month = isMonth(asked) ? asked : currentMonth();
  const { rows } = await voteTally(month);
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [q(r.email), q(r.handle), r.updated_at].join(","));
  return new Response(["email,handle,voted_at", ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="creator-votes-${month}.csv"`,
    },
  });
}
