"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Site-wide click feedback. The pressed-down look is plain CSS (globals.css). This adds the "working"
// state: once a form is sent or a button-style link is clicked, that button dims, shows a small spinner
// and ignores further clicks until the next page arrives (or 8 seconds pass, in case nothing happens).
const BUSY_MS = 8000;

function clearBusy() {
  document.querySelectorAll("[data-busy]").forEach((el) => el.removeAttribute("data-busy"));
}

function markBusy(el: Element) {
  el.setAttribute("data-busy", "");
  window.setTimeout(() => el.removeAttribute("data-busy"), BUSY_MS);
}

export default function PressFx() {
  const pathname = usePathname();

  // A new page arrived: nothing is "working" any more.
  useEffect(() => {
    clearBusy();
  }, [pathname]);

  useEffect(() => {
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null;
      const btn =
        (e.submitter as Element | null) ??
        form?.querySelector('button[type="submit"], button:not([type]), input[type="submit"]');
      // Wait a tick so the button's own name/value still goes out with the form.
      if (btn) window.setTimeout(() => markBusy(btn), 0);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a.pill, a.label") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;
      try {
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin) return;
        if (url.pathname === location.pathname && url.search === location.search) return;
      } catch {
        return;
      }
      markBusy(a);
    };

    document.addEventListener("submit", onSubmit);
    document.addEventListener("click", onClick);
    window.addEventListener("pageshow", clearBusy);
    return () => {
      document.removeEventListener("submit", onSubmit);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", clearBusy);
    };
  }, []);

  return null;
}
