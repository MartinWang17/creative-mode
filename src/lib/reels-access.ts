// Who can see the Reel library. Kept apart from lib/reels.ts (which reads files) so the header can use it.

// Admin only until Martin turns it on for members. Flip this to true to open it up.
export const REELS_OPEN_TO_MEMBERS = false;

export function canSeeReels(viewer: { isAdmin: boolean; hasAccess?: boolean } | null | undefined) {
  if (!viewer) return false;
  return viewer.isAdmin || (REELS_OPEN_TO_MEMBERS && !!viewer.hasAccess);
}
