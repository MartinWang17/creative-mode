// Scheduling in Eastern time, the time zone Martin works in.

// "2027-03-14T20:00" typed in an Eastern-time box -> the exact moment as ISO. Handles summer time (EDT)
// and winter time (EST), which a fixed "-05:00" does not.
export function easternToIso(local: string | null | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local ?? "");
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  // How far Eastern is from UTC at about that moment, read from the calendar itself.
  const offset = (at: number) => {
    const p = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(new Date(at));
    const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")) - at;
  };
  let t = asUtc - offset(asUtc);
  t = asUtc - offset(t);
  return new Date(t).toISOString();
}

// A breakdown is live when it is published and its go-live time has passed. "Publish" sets that time to now;
// "Schedule" sets it in the future, and the breakdown appears by itself at that moment (nothing has to run).
export function isLive(b: { published?: boolean | null; published_at?: string | null } | null | undefined, now = new Date()) {
  if (!b?.published) return false;
  return !b.published_at || new Date(b.published_at) <= now;
}

export function isScheduled(b: { published?: boolean | null; published_at?: string | null }, now = new Date()) {
  return !!b.published && !!b.published_at && new Date(b.published_at) > now;
}
