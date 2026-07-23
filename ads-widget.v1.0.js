/**
 * Ads Widget v1.0 — Basic iframe
 * ───────────────────────────────────
 * সবচেয়ে সাধারণ ভার্সন — একটি iframe দিয়ে র‍্যান্ডম অ্যাড দেখায়।
 * কোনো responsive handling নেই, কোনো error handling নেই।
 *
 * ব্যবহার:
 *   <script>window.adsClickUrl = "https://your-link.com";</script>
 *   <script src="https://adscdn.pages.dev/ads-widget.v1.0.js"></script>
 *
 * সীমাবদ্ধতা:
 *   ✗ iframe height cutting সমস্যা
 *   ✗ CSS conflict হতে পারে
 *   ✗ Responsive না
 *   ✗ Error handling নেই
 *   ✗ Tracking নেই
 *   ✗ রোটেশন নেই
 */
(function () {
  "use strict";

  var clickUrl = window.adsClickUrl || "/";
  var basePath = (function () {
    var s = document.currentScript && document.currentScript.src || "";
    return s.substring(0, s.lastIndexOf("/") + 1);
  })();
  var count = window.adsCount || 11;
  var adIndex = Math.floor(Math.random() * count) + 1;

  var iframe = document.createElement("iframe");
  iframe.src = basePath + "ads/" + adIndex + ".html";
  iframe.style.cssText = "width:100%;height:70px;border:none;overflow:hidden;";
  iframe.setAttribute("scrolling", "no");
  iframe.setAttribute("frameborder", "0");
  iframe.setAttribute("loading", "lazy");

  var ref = document.currentScript;
  if (ref && ref.parentNode) {
    ref.parentNode.insertBefore(iframe, ref);
  }
})();