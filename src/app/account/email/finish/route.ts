import { NextResponse, type NextRequest } from "next/server";
import { adminEmails, siteUrl } from "@/lib/env";
import { moveMembership, notifyOldEmail, openTicket } from "@/lib/email-change";
import { getViewer } from "@/lib/members";

// Step 2 of changing the login email. The member lands here right after logging in through the link that was
// sent to the NEW address. Being logged in as that address is the proof they own it; the sealed ticket says
// which membership to move. Only then does anything change.
export async function GET(request: NextRequest) {
  const base = siteUrl(request.headers);
  const to = (path: string) => NextResponse.redirect(`${base}${path}`, 303);
  const ticket = openTicket(request.nextUrl.searchParams.get("t") ?? "");
  const viewer = await getViewer();
  if (!ticket || !viewer || viewer.email !== ticket.newEmail) return to("/account/email?error=expired");
  // Admin access comes from a fixed list of emails, so an admin address is never moved this way.
  if (adminEmails().includes(ticket.oldEmail)) return to("/account/email?error=failed");

  const result = await moveMembership(ticket.oldEmail, ticket.newEmail);
  if (result === "done") {
    await notifyOldEmail(ticket.oldEmail, ticket.newEmail);
    return to("/account?email=changed");
  }
  return to(`/account/email?error=${result === "taken" ? "taken" : result === "gone" ? "none" : "failed"}`);
}
