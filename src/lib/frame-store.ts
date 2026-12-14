// Breakdowns and HTML resources (checklists, the scorecard) open in a sandboxed frame with a throwaway origin,
// so their scripts can't touch the member's login. A side effect: the browser gives that frame no localStorage,
// so ticked boxes and typed notes were lost on every refresh (member report, Dec 13).
//
// This script is added to the page when it is served, so no file needs re-uploading. It gives the page a
// stand-in localStorage: the saved values arrive in the frame's name (set by components/BreakdownFrame.tsx,
// which keeps them in the site's own localStorage), and every change is posted back to be saved.
// It also lets links to pages on this site ("/library", "/7-day/scorecard") open in the main window
// instead of inside the frame.
const SHIM = `<script>(function(){var d={};try{var n=JSON.parse(window.name||"{}");if(n&&n.__cm===1&&n.d&&typeof n.d==="object")d=n.d}catch(e){}function post(){try{parent.postMessage({type:"cm-store",d:d},"*")}catch(e){}}var s={getItem:function(k){k=String(k);return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[String(k)]=String(v);post()},removeItem:function(k){delete d[String(k)];post()},clear:function(){d={};post()},key:function(i){return Object.keys(d)[i]||null}};try{Object.defineProperty(s,"length",{get:function(){return Object.keys(d).length}});Object.defineProperty(window,"localStorage",{value:s,configurable:true})}catch(e){}addEventListener("click",function(e){var t=e.target;var a=t&&t.closest?t.closest("a[href]"):null;if(!a)return;var h=a.getAttribute("href")||"";if(h.charAt(0)==="/"&&h.charAt(1)!=="/"&&!a.getAttribute("target"))a.setAttribute("target","_top")},true)})();</script>`;

// Must run before the page's own scripts, so it goes right after <head> (or at the very start).
export function withFrameStore(html: string) {
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + SHIM);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + SHIM);
  return SHIM + html;
}

// Same sandbox as before, plus: a link the reader clicks may take the whole page to another page of this site.
export const FRAME_SANDBOX =
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation";
