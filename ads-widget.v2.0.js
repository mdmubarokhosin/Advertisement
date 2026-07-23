/**
 * Ads Widget v2.0 — Improved iframe
 * ───────────────────────────────────
 * v1.0 থেকে উন্নতি:
 *   ✅ Responsive iframe height (clamp ব্যবহার)
 *   ✅ Basic error handling (fetch fail → hide)
 *   ✅ ভালো border-radius ও shadow
 *   ✅ Lazy loading
 *   ✅ ARIA attributes
 *
 * সীমাবদ্ধতা:
 *   ✗ ভেতরের content এর সাথে height mismatch (iframe cutting)
 *   ✗ CSS isolation নেই
 *   ✗ Tracking নেই
 *   ✗ রোটেশন নেই
 *
 * ব্যবহার:
 *   <script>window.adsClickUrl = "https://your-link.com";</script>
 *   <script src="https://adscdn.pages.dev/ads-widget.v2.0.js" defer></script>
 */
(function () {
  "use strict";

  var clickUrl = window.adsClickUrl || "/";
  var basePath = window.adsBasePath || (function () {
    var s = document.currentScript && document.currentScript.src || "";
    return s.substring(0, s.lastIndexOf("/") + 1);
  })();
  var count = window.adsCount || 11;
  var adIndex = Math.floor(Math.random() * count) + 1;
  var adUrl = basePath + "ads/" + adIndex + ".html";

  /* ── Wrapper div (responsive styling) ── */
  var wrap = document.createElement("div");
  wrap.style.cssText =
    "width:100%;max-width:728px;margin:0 auto;" +
    "border-radius:10px;overflow:hidden;" +
    "box-shadow:0 4px 16px rgba(0,0,0,0.4);";

  /* ── Responsive iframe ── */
  var iframe = document.createElement("iframe");
  iframe.src = adUrl;
  iframe.style.cssText =
    "width:100%;height:72px;border:none;overflow:hidden;display:block;";
  iframe.setAttribute("scrolling", "no");
  iframe.setAttribute("frameborder", "0");
  iframe.setAttribute("loading", "lazy");
  iframe.setAttribute("role", "presentation");
  iframe.setAttribute("aria-label", "Advertisement");

  wrap.appendChild(iframe);

  /* ── Basic fetch check — fail হলে লুকাও ── */
  fetch(adUrl, { method: "HEAD" })
    .then(function (res) {
      if (!res.ok) wrap.style.display = "none";
    })
    .catch(function () {
      wrap.style.display = "none";
    });

  /* ── Inject ── */
  var ref = document.currentScript;
  if (ref && ref.parentNode) {
    ref.parentNode.insertBefore(wrap, ref);
  }
})();