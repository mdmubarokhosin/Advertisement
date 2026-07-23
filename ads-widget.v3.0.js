/**
 * Ads Widget v3.0 — Production Level
 * ───────────────────────────────────
 * Shadow DOM + fetch() — iframe ছাড়াই কাজ করে।
 * CSS আইসোলেশন, রেসপন্সিভ, অটো হাইট, কোনো cutting নেই।
 *
 * ব্যবহার:
 *   <script>window.adsClickUrl = "https://your-link.com";</script>
 *   <script src="https://your-domain.com/ads-widget.v3.0.js" defer></script>
 *
 * অপশনাল কনফিগ (এই স্ক্রিপ্ট লোড করার আগে সেট করুন):
 *   window.adsClickUrl     — ক্লিকে রিডাইরেক্ট URL (ডিফল্ট: "/")
 *   window.adsBasePath     — HTML ফাইলের বেস URL (ডিফল্ট: স্ক্রিপ্টের পাথ)
 *   window.adsCount        — মোট HTML অ্যাড ফাইল সংখ্যা (ডিফল্ট: 11)
 */
(function () {
  "use strict";

  /* ───────── Config ───────── */
  var clickUrl = window.adsClickUrl || "/";
  var basePath = window.adsBasePath || (function () {
    var s = document.currentScript && document.currentScript.src || "";
    return s.substring(0, s.lastIndexOf("/") + 1);
  })();
  var count = window.adsCount || 11;

  /* ───────── Random ad ───────── */
  var adIndex = Math.floor(Math.random() * count) + 1;
  var adUrl = basePath + "ads/" + adIndex + ".html";

  /* ───────── Create host element ───────── */
  var host = document.createElement("div");
  host.style.cssText = "width:100%;display:block;cursor:pointer;";
  host.setAttribute("role", "link");
  host.setAttribute("tabindex", "0");

  /* ───────── Attach Shadow DOM ───────── */
  var shadowSupported = typeof host.attachShadow === "function";
  var target = shadowSupported ? host.attachShadow({ mode: "open" }) : host;

  /* ───────── Click → redirect ───────── */
  function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    window.open(clickUrl, "_blank", "noopener,noreferrer");
  }
  host.addEventListener("click", handleClick);
  host.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick(e);
    }
  });

  /* ───────── Loading placeholder ───────── */
  target.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:center;' +
    'min-height:60px;font-family:sans-serif;font-size:12px;color:#555;">' +
    "</div>";

  /* ───────── Fetch & inject HTML ───────── */
  fetch(adUrl)
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then(function (html) {
      target.innerHTML = html;

      /* Prevent inner links from navigating away */
      target.addEventListener("click", function (e) {
        var link = e.target.closest("a");
        if (link) {
          e.preventDefault();
          e.stopPropagation();
          window.open(clickUrl, "_blank", "noopener,noreferrer");
        }
      }, true);
    })
    .catch(function () {
      /* Silent fail — no broken UI */
      host.style.display = "none";
    });

  /* ───────── Inject into DOM ───────── */
  var ref = document.currentScript;
  if (ref && ref.parentNode) {
    ref.parentNode.insertBefore(host, ref);
  }
})();