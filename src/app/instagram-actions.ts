"use server";

import { redirect } from "next/navigation";
import { getViewer } from "@/lib/members";
import { saveInstagram } from "@/lib/instagram";
import { getStripe } from "@/lib/stripe";

// A logged-in member adds their Instagram handle (library banner).
export async function addMyInstagram(formData: FormData) {
  const viewer = await getViewer();
  const back = String(formData.get("back") ?? "/library");
  const safeBack = back.startsWith("/") && !back.startsWith("//") ? back : "/library";
  if (!viewer?.member) redirect(safeBack);
  const ok = await saveInstagram(viewer.email, String(formData.get("instagram") ?? "")).catch(() => false);
  redirect(`${safeBack}${safeBack.includes("?") ? "&" : "?"}ig=${ok ? "saved" : "bad"}`);
}

// Right after paying (welcome page): the buyer isn't logged in yet, so the Stripe checkout session proves who they are.
export async function addInstagramAfterCheckout(formData: FormData) {
  const sessionId = String(formData.get("session_id") ?? "");
  let ok = false;
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId, { expand: ["customer"] });
    const customer = session.customer;
    const email =
      (customer && typeof customer !== "string" && !customer.deleted ? customer.email : null) ??
      session.customer_details?.email ??
      null;
    if (email && session.status === "complete") ok = await saveInstagram(email, String(formData.get("instagram") ?? ""));
  } catch {
    ok = false;
  }
  redirect(`/welcome?session_id=${encodeURIComponent(sessionId)}&ig=${ok ? "saved" : "bad"}`);
}
