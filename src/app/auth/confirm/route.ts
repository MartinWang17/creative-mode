import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/env";
import { createAuthClient } from "@/lib/supabase/server";

// The magic link in the login email lands here.
// The link itself must NOT log anyone in: Gmail's long-press preview, in-app browsers and email security
// scanners all open links in the background, which used up the one-time token before the person got there
// ("That link has expired"). So a token_hash link only shows a "Log in" button (/login/confirm), and the
// token is spent when that button is pressed (the POST below).
export async function GET(request: NextRequest) {
  const base = siteUrl(request.headers);
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");
  const type = searchParams.get("type") ?? "email";
  const next = safeNext(searchParams.get("next"));

  if (tokenHash) {
    const q = new URLSearchParams({ token_hash: tokenHash, type, next });
    return NextResponse.redirect(`${base}/login/confirm?${q}`);
  }
  // Older emails carry a one-time code that only works in the browser that asked for it.
  if (code) {
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${base}${next}`);
  }
  return NextResponse.redirect(`${base}/login?error=link`);
}

// The "Log in" button on /login/confirm posts here. This is the step that spends the one-time token.
export async function POST(request: NextRequest) {
  const base = siteUrl(request.headers);
  const form = await request.formData();
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "email") as EmailOtpType;
  const next = safeNext(String(form.get("next") ?? ""));
  const supabase = await createAuthClient();

  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${base}${next}`, 303);
    console.error("verifyOtp failed", error.status, error.code, error.message);
  }
  // Already logged in here (pressed twice, or came back to the email later)? Just carry on.
  const { data } = await supabase.auth.getUser();
  if (data.user) return NextResponse.redirect(`${base}${next}`, 303);
  return NextResponse.redirect(`${base}/login?error=link`, 303);
}

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/library";
}
