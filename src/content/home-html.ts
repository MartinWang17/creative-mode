// Markup for the home page, ported from the approved preview. Plain HTML so it matches the preview exactly.
// Styles: src/app/landing.css. Motion: src/components/LandingFx.tsx.
export const homeHtml = `<section class="hero">
  <div class="drift" id="drift" aria-hidden="true"></div>
  <div class="wrap hometop"><a class="login label" href="/login">Log in</a></div>
  <div class="wrap">
    <div class="wm" id="wm" aria-label="Creative Mode">
      <span class="base"><b class="l1">CREATIVE</b><b class="l2">MODE</b></span>
    </div>
    <p class="by label">By <a href="https://www.instagram.com/martinwang.mp4/" target="_blank" rel="noreferrer">Martin Wang</a></p>
    <p class="hlinks"><a href="https://www.youtube.com/@martinwang.mp4" target="_blank" rel="noreferrer" aria-label="YouTube" title="YouTube"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg></a><a href="mailto:martin@joincreativemode.com" aria-label="Email martin@joincreativemode.com" title="martin@joincreativemode.com"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/></svg></a></p>
    <a class="pill label" href="/creator-breakdown"><span class="sq"></span><span>Creator Breakdowns</span><span aria-hidden="true">→</span></a>
  </div>
</section>
<footer><div class="wrap"><span>© 2026 Creative Mode</span><span>Creators featured are not affiliated with or endorsed by Creative Mode.</span><span class="legal"><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a> · <a href="/refunds">Refunds</a> · <a href="mailto:martin@joincreativemode.com">martin@joincreativemode.com</a></span></div></footer>
`;
