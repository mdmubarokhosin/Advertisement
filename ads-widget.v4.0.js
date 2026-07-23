/**
 * Ads Widget v4.0 — Production Level
 * ───────────────────────────────────
 * Shadow DOM + fetch() — iframe ছাড়াই কাজ করে।
 * CSS আইসোলেশন, রেসপন্সিভ, অটো হাইট, কোনো cutting নেই।
 *
 * v4.0 নতুন ফিচার:
 *   ✅ ক্লিক ও ইম্প্রেশন ট্র্যাকিং (Analytics)
 *   ✅ অ্যাড রোটেশন / ক্যারোসেল (স্বয়ংক্রিয় পরিবর্তন)
 *   ✅ সেশনে ডুপ্লিকেট এড়ানো
 *   ✅ ইম্প্রেশন ট্র্যাকিং পিক্সেল (1x1)
 *   ✅ রিট্রাই লজিক (ব্যর্থ হলে আবার চেষ্টা)
 *   ✅ ডার্ক/লাইট মোড ডিটেকশন
 *
 * ব্যবহার:
 *   <script>
 *     window.adsClickUrl = "https://your-link.com";
 *     window.adsTrackClickUrl = "https://analytics.com/track";
 *     window.adsTrackImpressionUrl = "https://analytics.com/impression";
 *     window.adsRefreshInterval = 8; // সেকেন্ডে অ্যাড পরিবর্তন (0 = বন্ধ)
 *     window.adsTheme = "auto"; // "dark" | "light" | "auto"
 *   </script>
 *   <script src="https://your-domain.com/ads-widget.v4.0.js" defer></script>
 *
 * কনফিগ (এই স্ক্রিপ্ট লোড করার আগে সেট করুন):
 *   window.adsClickUrl            — ক্লিকে রিডাইরেক্ট URL (ডিফল্ট: "/")
 *   window.adsBasePath            — HTML ফাইলের বেস URL (ডিফল্ট: স্ক্রিপ্টের পাথ)
 *   window.adsCount               — মোট HTML অ্যাড ফাইল সংখ্যা (ডিফল্ট: 11)
 *   window.adsTrackClickUrl       — ক্লিক ট্র্যাকিং এন্ডপয়েন্ট URL (ডিফল্ট: "")
 *   window.adsTrackImpressionUrl  — ইম্প্রেশন ট্র্যাকিং এন্ডপয়েন্ট URL (ডিফল্ট: "")
 *   window.adsRefreshInterval     — অ্যাড রোটেশন ইন্টারভাল, সেকেন্ড (ডিফল্ট: 0 = বন্ধ)
 *   window.adsRetryCount          — ব্যর্থ হলে সর্বোচ্চ রিট্রাই সংখ্যা (ডিফল্ট: 3)
 *   window.adsTheme               — থিম ফোর্স: "dark" | "light" | "auto" (ডিফল্ট: "auto")
 */
(function () {
  "use strict";

  /* ═══════════════════════════════════════════
     ১. CONFIGURATION
     ═══════════════════════════════════════════ */
  var clickUrl = window.adsClickUrl || "/";
  var basePath = window.adsBasePath || (function () {
    var s = document.currentScript && document.currentScript.src || "";
    return s.substring(0, s.lastIndexOf("/") + 1);
  })();
  var count = window.adsCount || 11;

  /* ── v4.0 নতুন কনফিগ ── */
  var trackClickUrl      = window.adsTrackClickUrl || "";
  var trackImpressionUrl = window.adsTrackImpressionUrl || "";
  var refreshSec         = window.adsRefreshInterval || 0;
  var refreshMs          = refreshSec * 1000;
  var retryMax           = window.adsRetryCount || 3;
  var themeMode          = window.adsTheme || "auto";

  /* ═══════════════════════════════════════════
     ২. SESSION DUPLICATE AVOIDANCE
     একই সেশনে একই অ্যাড বারবার দেখাবে না।
     sessionStorage এ দেখানো অ্যাডের index সেভ থাকে।
     ═══════════════════════════════════════════ */
  var SESSION_KEY = "_ads_widget_shown";
  var shownAds = [];

  try {
    var _stored = sessionStorage.getItem(SESSION_KEY);
    if (_stored) shownAds = JSON.parse(_stored);
  } catch (_e) { /* sessionStorage ব্লক থাকলে ইগনোর */ }

  function _saveShown() {
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(shownAds)); }
    catch (_e) { /* ignore */ }
  }

  /** exclude অ্যারেতে থাকা index বাদ দিয়ে র‍্যান্ডম ইনডেক্স রিটার্ন করে */
  function getRandomIndex(exclude) {
    var available = [];
    for (var i = 1; i <= count; i++) {
      if (exclude.indexOf(i) === -1) available.push(i);
    }
    if (available.length === 0) {
      shownAds = [];
      _saveShown();
      return Math.floor(Math.random() * count) + 1;
    }
    return available[Math.floor(Math.random() * available.length)];
  }

  /* ═══════════════════════════════════════════
     ৩. DARK / LIGHT MODE DETECTION
     ─ OS preference (prefers-color-scheme)
     ─ Parent page class-based detection
     ─ Real-time theme change listener
     ═══════════════════════════════════════════ */
  var isDark = true;

  function detectTheme() {
    if (themeMode !== "auto") return themeMode === "dark";

    var htmlEl = document.documentElement;
    var bodyEl = document.body;
    var classStr = (
      (htmlEl ? htmlEl.className : "") + " " +
      (bodyEl ? bodyEl.className : "")
    ).toLowerCase();

    /* class-based: সবচেয়ে সাধারণ dark mode class গুলো */
    var hasDark  = /(^|\s)(dark|dark-mode|theme-dark|night-mode|dark-theme)(\s|$)/.test(classStr);
    var hasLight = /(^|\s)(light|light-mode|theme-light|day-mode|light-theme)(\s|$)/.test(classStr);

    if (hasDark && !hasLight) return true;
    if (hasLight && !hasDark) return false;

    /* data-attribute based: Tailwind, Docusaurus, etc. */
    var dataTheme = htmlEl ? (htmlEl.getAttribute("data-theme") || htmlEl.getAttribute("data-color-mode") || "").toLowerCase() : "";
    if (dataTheme === "dark") return true;
    if (dataTheme === "light") return false;

    /* OS-level fallback */
    return window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : true;
  }

  isDark = detectTheme();

  /* ── রিয়েল-টাইম থিম পরিবর্তন শুনুন ── */
  var _themeObserver = null;

  function startThemeObserver() {
    /* OS preference change */
    if (window.matchMedia) {
      var mql = window.matchMedia("(prefers-color-scheme: dark)");
      if (mql.addEventListener) {
        mql.addEventListener("change", function () { applyTheme(); });
      } else if (mql.addListener) {
        mql.addListener(function () { applyTheme(); });
      }
    }

    /* Class / data-attribute change on <html> */
    try {
      _themeObserver = new MutationObserver(function () { applyTheme(); });
      _themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "data-color-mode"]
      });
      if (document.body) {
        _themeObserver.observe(document.body, {
          attributes: true,
          attributeFilter: ["class"]
        });
      }
    } catch (_e) { /* MutationObserver সাপোর্ট না থাকলে */ }
  }

  function applyTheme() {
    var wasDark = isDark;
    isDark = detectTheme();

    if (isDark === wasDark) return; /* পরিবর্তন না হলে কিছু করব না */

    host.setAttribute("data-theme", isDark ? "dark" : "light");
    if (currentAdHtml) {
      injectAdContent(currentAdHtml, currentAdIndex, false);
    }
  }

  /* ── লাইট মোড CSS ওভাররাইড (ডার্ক থিমের অ্যাডকে লাইটে রূপান্তর) ── */
  /* Brand: Teal (#0d9488) — modern professional */
  var LIGHT_CSS =
    ".ad-banner{" +
      "background:linear-gradient(135deg,#f8fafc,#f0fdfa)!important;" +
      "border-color:rgba(13,148,136,0.18)!important;" +
      "box-shadow:0 6px 20px rgba(13,148,136,0.10)!important;" +
    "}" +
    ".ad-banner:hover{" +
      "box-shadow:0 12px 30px rgba(13,148,136,0.18)!important;" +
      "border-color:rgba(13,148,136,0.35)!important;" +
    "}" +
    ".ad-title{" +
      "color:#134e4a!important;" +
      "text-shadow:none!important;" +
    "}" +
    ".ad-subtitle{" +
      "color:#0d9488!important;" +
    "}" +
    ".ad-badge{" +
      "background:rgba(220,38,38,0.08)!important;" +
      "border-color:rgba(220,38,38,0.30)!important;" +
    "}" +
    ".ad-badge-dot{" +
      "background-color:#ef4444!important;" +
    "}" +
    ".ad-icon-side::before{" +
      "border-color:rgba(13,148,136,0.55)!important;" +
    "}" +
    ".ad-btn{" +
      "background:#0d9488!important;" +
      "color:#ffffff!important;" +
      "box-shadow:0 0 0 0 rgba(13,148,136,0.6)!important;" +
    "}" +
    ".ad-banner:hover .ad-btn{" +
      "box-shadow:0 6px 15px rgba(13,148,136,0.55)!important;" +
    "}" +
    ".ad-banner::after{" +
      "opacity:0.07!important;" +
      "filter:invert(1)!important;" +
    "}";

  /* ═══════════════════════════════════════════
     ৪. ANALYTICS — CLICK & IMPRESSION TRACKING
     sendBeacon → Image fallback
     ═══════════════════════════════════════════ */

  /**
   * ট্র্যাকিং URL এ data পাঠায়
   * @param {string} url    - বেস ট্র্যাকিং URL
   * @param {object} data   - কী-ভ্যালু পেয়ার
   */
  function fireTrackingPixel(url, data) {
    if (!url) return;

    var params = [];
    var keys = Object.keys(data);
    for (var k = 0; k < keys.length; k++) {
      params.push(encodeURIComponent(keys[k]) + "=" + encodeURIComponent(data[keys[k]]));
    }
    var sep = url.indexOf("?") === -1 ? "?" : "&";
    var fullUrl = url + sep + params.join("&");

    /* sendBeacon: পেজ আনলোডেও নির্ভরযোগ্য */
    if (navigator.sendBeacon) {
      try { navigator.sendBeacon(fullUrl); } catch (_e) { /* fallback */ }
      return;
    }

    /* Fallback: 1x1 Image pixel */
    var img = new Image();
    img.width = 1;
    img.height = 1;
    img.style.cssText = "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;";
    img.src = fullUrl;
  }

  function trackClick(adIdx) {
    fireTrackingPixel(trackClickUrl, {
      event: "click",
      ad: adIdx,
      page: window.location.href,
      ts: Date.now(),
      r: Math.random().toString(36).substr(2, 8)
    });
  }

  function trackImpression(adIdx) {
    fireTrackingPixel(trackImpressionUrl, {
      event: "impression",
      ad: adIdx,
      page: window.location.href,
      ts: Date.now(),
      theme: isDark ? "dark" : "light",
      r: Math.random().toString(36).substr(2, 8)
    });
  }

  /**
   * ১x১ ইম্প্রেশন পিক্সেল (ফিচার #৯)
   * অ্যাড লোড হলে একটি অদৃশ্য 1x1 img রেন্ডার হয়
   * যা সার্ভারে impression count বাড়ায়
   */
  function fireImpressionPixel(adIdx) {
    if (!trackImpressionUrl) return;

    /* Query params সহ pixel URL তৈরি */
    var sep = trackImpressionUrl.indexOf("?") === -1 ? "?" : "&";
    var pixelSrc = trackImpressionUrl + sep +
      "ad=" + adIdx +
      "&page=" + encodeURIComponent(window.location.href) +
      "&ts=" + Date.now() +
      "&theme=" + (isDark ? "dark" : "light") +
      "&r=" + Math.random().toString(36).substr(2, 8);

    var pixel = document.createElement("img");
    pixel.width = 1;
    pixel.height = 1;
    pixel.alt = "";
    pixel.style.cssText = "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;border:none;";
    pixel.setAttribute("aria-hidden", "true");
    pixel.src = pixelSrc;

    /* Shadow DOM বা fallback target এ যোগ করুন */
    target.appendChild(pixel);
  }

  /* ═══════════════════════════════════════════
     ৫. HOST ELEMENT & SHADOW DOM
     ═══════════════════════════════════════════ */
  var host = document.createElement("div");
  host.style.cssText = "width:100%;display:block;cursor:pointer;position:relative;";
  host.setAttribute("role", "link");
  host.setAttribute("tabindex", "0");
  host.setAttribute("data-theme", isDark ? "dark" : "light");

  var shadowSupported = typeof host.attachShadow === "function";
  var target = shadowSupported ? host.attachShadow({ mode: "open" }) : host;

  /* ═══════════════════════════════════════════
     ৬. CLICK HANDLER (ট্র্যাকিং সহ)
     ═══════════════════════════════════════════ */
  function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (currentAdIndex) trackClick(currentAdIndex);
    window.open(clickUrl, "_blank", "noopener,noreferrer");
  }

  host.addEventListener("click", handleClick);
  host.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick(e);
    }
  });

  /* ═══════════════════════════════════════════
     ৭. LOADING PLACEHOLDER
     ═══════════════════════════════════════════ */
  target.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:center;' +
    'min-height:60px;font-family:sans-serif;font-size:12px;color:#555;">' +
    "</div>";

  /* ═══════════════════════════════════════════
     ৮. RETRY LOGIC (ফিচার #১০)
     fetch ব্যর্থ হলে ভিন্ন index দিয়ে আবার চেষ্টা
     ═══════════════════════════════════════════ */

  /**
   * @param {number}   adIdx   - শুরুতে যে index চেষ্টা করব
   * @param {number}   retries - বাকি রিট্রাই সংখ্যা
   * @param {array}    tried   - যে index গুলো ইতিমধ্যে চেষ্টা হয়েছে
   * @param {function} cb      - cb(error, html, finalIndex)
   */
  function fetchWithRetry(adIdx, retries, tried, cb) {
    var url = basePath + "ads/" + adIdx + ".html";

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (html) {
        cb(null, html, adIdx);
      })
      .catch(function () {
        tried.push(adIdx);
        if (retries > 0) {
          var nextIdx = getRandomIndex(tried);
          fetchWithRetry(nextIdx, retries - 1, tried, cb);
        } else {
          cb(new Error("All retries failed"));
        }
      });
  }

  /* ═══════════════════════════════════════════
     ৯. AD ROTATION / CAROUSEL (ফিচার #২)
     নির্দিষ্ট সময় পর পর অ্যাড পরিবর্তন হয়
     Fade-out → Fetch → Fade-in ট্রানজিশন
     ═══════════════════════════════════════════ */
  var currentAdIndex = null;
  var currentAdHtml  = null;
  var rotationTimer   = null;
  var isTransitioning = false;

  /** অ্যাড HTML টার্গেটে ইনজেক্ট করে */
  function injectAdContent(html, adIdx, withFadeIn) {
    currentAdIndex = adIdx;
    currentAdHtml  = html;

    /* Session tracking */
    if (shownAds.indexOf(adIdx) === -1) {
      shownAds.push(adIdx);
      _saveShown();
    }

    /* Fade wrapper */
    var wrap = document.createElement("div");
    wrap.style.cssText =
      "opacity:0;transform:translateY(6px);" +
      "transition:opacity 0.4s ease,transform 0.4s ease;";
    wrap.innerHTML = html;

    target.innerHTML = "";
    target.appendChild(wrap);

    /* লাইট মোড হলে CSS override যোগ */
    if (!isDark) {
      var styleOverride = document.createElement("style");
      styleOverride.textContent = LIGHT_CSS;
      target.appendChild(styleOverride);
    }

    /* Inner link intercept */
    target.addEventListener("click", function (e) {
      var link = e.target.closest && e.target.closest("a");
      if (link) {
        e.preventDefault();
        e.stopPropagation();
        handleClick(e);
      }
    }, true);

    /* Fade-in animation */
    if (withFadeIn !== false) {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          wrap.style.opacity = "1";
          wrap.style.transform = "translateY(0)";
        });
      });
    } else {
      wrap.style.opacity = "1";
      wrap.style.transform = "translateY(0)";
    }
  }

  /** রোটেশন শুরু */
  function startRotation() {
    stopRotation();
    if (refreshMs <= 0) return;

    rotationTimer = setInterval(function () {
      if (isTransitioning) return;
      isTransitioning = true;

      var nextIdx = getRandomIndex(shownAds);
      fetchWithRetry(nextIdx, retryMax, [], function (err, html, idx) {
        if (err) { isTransitioning = false; return; }

        /* Fade-out বর্তমান অ্যাড */
        var currentWrap = target.firstElementChild;
        if (currentWrap) {
          currentWrap.style.opacity = "0";
          currentWrap.style.transform = "translateY(-6px)";
        }

        /* Fade-out শেষে নতুন অ্যাড বসাও */
        setTimeout(function () {
          injectAdContent(html, idx, true);
          fireImpressionPixel(idx);
          trackImpression(idx);
          isTransitioning = false;
        }, 400);
      });
    }, refreshMs);
  }

  function stopRotation() {
    if (rotationTimer) {
      clearInterval(rotationTimer);
      rotationTimer = null;
    }
  }

  /* Tab hidden হলে রোটেশন পজ, দৃশ্যমান হলে রিজিউম */
  if (refreshMs > 0) {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopRotation();
      } else {
        startRotation();
      }
    });
  }

  /* ═══════════════════════════════════════════
     ১০. INITIAL LOAD
     ═══════════════════════════════════════════ */
  var initialIndex = getRandomIndex(shownAds);

  fetchWithRetry(initialIndex, retryMax, [initialIndex], function (err, html, idx) {
    if (err) {
      /* সব retry ব্যর্থ — silent fail */
      host.style.display = "none";
      return;
    }

    injectAdContent(html, idx, true);

    /* ইম্প্রেশন ট্র্যাকিং */
    fireImpressionPixel(idx);
    trackImpression(idx);

    /* থিম অবজার্ভার শুরু */
    startThemeObserver();

    /* রোটেশন শুরু */
    if (refreshMs > 0) {
      startRotation();
    }
  });

  /* ═══════════════════════════════════════════
     ১১. INJECT INTO DOM
     ═══════════════════════════════════════════ */
  var ref = document.currentScript;
  if (ref && ref.parentNode) {
    ref.parentNode.insertBefore(host, ref);
  }
})();