import Link from "next/link";
import Wordmark from "@/components/Wordmark";
import { offer } from "@/lib/offer";
import { canSeeReels } from "@/lib/reels-access";

// Header + footer used by every member page.
export default function Shell({
  children,
  viewer,
  wide = false,
  pending = false,
}: {
  children: React.ReactNode;
  viewer?: { email: string; isAdmin: boolean; hasAccess?: boolean } | null;
  // Full-width main area with no side padding (used by the breakdown viewer).
  wide?: boolean;
  // Shown for a moment while the next page loads: we don't know who is logged in yet, so no Log in / Account link.
  pending?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-6">
        <Wordmark />
        <nav className="label flex flex-wrap items-center justify-end gap-x-4 gap-y-2 whitespace-nowrap text-xs text-chalk/85 sm:gap-x-6 sm:text-sm">
          <Link href="/library" className="hover:text-chalk">
            Library
          </Link>
          <Link href="/resources" className="hover:text-chalk">
            Resources
          </Link>
          {viewer?.hasAccess && (
            <Link href="/vote" className="hover:text-chalk">
              Vote + feedback
            </Link>
          )}
          {pending ? null : viewer ? (
            <>
              {canSeeReels(viewer) && (
                <Link href="/reels" className="hover:text-chalk">
                  Reels
                </Link>
              )}
              {viewer.isAdmin && (
                <Link href="/admin" className="hover:text-chalk">
                  Admin
                </Link>
              )}
              <Link href="/account" className="hover:text-chalk">
                Account
              </Link>
            </>
          ) : (
            <Link href="/login" className="hover:text-chalk">
              Log in
            </Link>
          )}
        </nav>
      </header>
      <main className={wide ? "w-full flex-1 pb-20" : "mx-auto w-full max-w-6xl flex-1 px-6 pb-20"}>{children}</main>
      <footer className="border-t-2 border-oak">
        {viewer && (
          <p className="mx-auto max-w-6xl px-6 pt-8 text-sm text-chalk/80">
            Need help or have feedback? Email{" "}
            <a href={`mailto:${offer.supportEmail}`} className="text-chalk underline decoration-birch underline-offset-4">
              {offer.supportEmail}
            </a>{" "}
            (faster than an Instagram DM).
          </p>
        )}
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-8 text-sm text-chalk/65">
          <span>
            © {new Date().getFullYear()} Creative Mode. Creators featured are not affiliated with or
            endorsed by Creative Mode.
          </span>
          <span className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/terms" className="hover:text-chalk">Terms</Link>
            <Link href="/privacy" className="hover:text-chalk">Privacy</Link>
            <Link href="/refunds" className="hover:text-chalk">Refunds</Link>
            <a href={`mailto:${offer.contactEmail}`} className="hover:text-chalk">{offer.contactEmail}</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
