# Ads Widget v4.0 — Production Level

JPG ইমেজের বদলে **HTML/CSS** দিয়ে তৈরি রেসপন্সিভ বিজ্ঞাপন ব্যানার।
**iframe নেই** — Shadow DOM + fetch() দিয়ে প্রোডাকশন লেভেলে কাজ করে।

## ফাইল স্ট্রাকচার

```
advertisement-main/
├── README.md
├── ads-widget.v3.0.js     ← v3.0 (লিগ্যাসি)
├── ads-widget.v4.0.js     ← v4.0 (latest, ৬টি নতুন ফিচার সহ)
└── ads/                   ← HTML ব্যানার ফোল্ডার
    ├── 1.html             ← FIFA World Cup 2026
    ├── 2.html             ← ICC Cricket World Cup
    ├── 3.html             ← IPL T20 Live Match
    ├── 4.html             ← EURO Football Live
    ├── 5.html             ← Latest Movies
    ├── 6.html             ← TV Series
    ├── 7.html             ← Anime World
    ├── 8.html             ← Live News Channel
    ├── 9.html             ← Gaming Live Stream
    ├── 10.html            ← Web Series
    └── 11.html            ← La Liga & Bundesliga
```

## ব্যবহার নিয়ম

### বেসিক

`#` এর বদলে আপনার **রিডাইরেক্ট URL** দিন এবং Blogger Widget-এ পেস্ট করুন:

```html
<script>window.adsClickUrl = "#";</script>
<script src="https://adscdn.pages.dev/ads-widget.v4.0.js" defer></script>
```

### ফুল কনফিগারেশন (সব ফিচার সহ)

```html
<script>
  window.adsClickUrl            = "https://your-link.com";
  window.adsBasePath            = "https://adscdn.pages.dev/";
  window.adsCount               = 11;
  window.adsTrackClickUrl       = "";  // ট্র্যাকিং এন্ডপয়েন্ট (নিচে বিস্তারিত)
  window.adsTrackImpressionUrl  = "";  // ইম্প্রেশন পিক্সেল (নিচে বিস্তারিত)
  window.adsRefreshInterval     = 8;   // প্রতি ৮ সেকেন্ডে অ্যাড পরিবর্তন
  window.adsRetryCount          = 3;   // ব্যর্থ হলে ৩ বার রিট্রাই
  window.adsTheme               = "auto"; // "dark" | "light" | "auto"
</script>
<script src="https://adscdn.pages.dev/ads-widget.v4.0.js" defer></script>
```

### কনফিগারেশন অপশন

| অপশন | ডিফল্ট | বিবরণ |
|-------|--------|--------|
| `adsClickUrl` | `"/"` | ক্লিকে রিডাইরেক্ট URL |
| `adsBasePath` | স্ক্রিপ্টের পাথ | HTML ফাইলের বেস URL (অটো `ads/` যোগ করে) |
| `adsCount` | `11` | মোট HTML অ্যাড ফাইল সংখ্যা |
| `adsTrackClickUrl` | `""` | ক্লিক ট্র্যাকিং এন্ডপয়েন্ট URL |
| `adsTrackImpressionUrl` | `""` | ইম্প্রেশন ট্র্যাকিং এন্ডপয়েন্ট URL (১x১ পিক্সেল) |
| `adsRefreshInterval` | `0` | অ্যাড রোটেশন ইন্টারভাল (সেকেন্ড), `0` = বন্ধ |
| `adsRetryCount` | `3` | fetch ব্যর্থ হলে সর্বোচ্চ রিট্রাই সংখ্যা |
| `adsTheme` | `"auto"` | থিম: `"dark"`, `"light"`, বা `"auto"` |

## v4.0 নতুন ফিচার

### ১. ক্লিক ও ইম্প্রেশন ট্র্যাকিং (Analytics)

ক্লিক ও ইম্প্রেশনের ডাটা `adsTrackClickUrl` ও `adsTrackImpressionUrl` এ পাঠায়।

**পাঠানো ডাটা:**
- `event` — `click` বা `impression`
- `ad` — অ্যাড ইনডেক্স (1-11)
- `page` — বর্তমান পেজ URL
- `ts` — টাইমস্ট্যাম্প
- `theme` — `dark` বা `light` (শুধু impression)
- `r` — র‍্যান্ডম স্ট্রিং (cache busting)

**টেকনোলজি:** `navigator.sendBeacon()` → `Image` ফলব্যাক। পেজ আনলোডেও নির্ভরযোগ্য।

### ২. অ্যাড রোটেশন / ক্যারোসেল

`adsRefreshInterval` সেট করলে নির্দিষ্ট সেকেন্ড পর পর অ্যাড অটো-পরিবর্তন হয়:

- **Fade-out** → নতুন অ্যাড fetch → **Fade-in** স্মুথ ট্রানজিশন
- Tab hidden হলে রোটেশন **পজ**, দৃশ্যমান হলে **রিজিউম**
- ট্রানজিশন চলাকালীন ডুবল-ফায়ার প্রতিরোধ

### ৩. সেশনে ডুপ্লিকেট এড়ানো

একই ব্রাউজার সেশনে একই অ্যাড বারবার দেখাবে না।

- `sessionStorage` এ দেখানো অ্যাডের index সেভ থাকে
- সব অ্যাড দেখানো হলে অটো রিসেট
- নতুন ট্যাব = নতুন সেশন = নতুন ক্রম

### ৯. ইম্প্রেশন ট্র্যাকিং পিক্সেল (1x1)

অ্যাড লোড হলে Shadow DOM এর ভিতর একটি অদৃশ্য **1x1 পিক্সেল img** রেন্ডার হয়।

- `adsTrackImpressionUrl` এ query params সহ রিকোয়েস্ট যায়
- `aria-hidden="true"` দিয়ে অ্যাক্সেসিবিলিটি বজায় থাকে
- সার্ভার সাইডে এই রিকোয়েস্ট গুনলেই impression count পাওয়া যায়

### ১০. রিট্রাই লজিক

HTML fetch ব্যর্থ হলে অটোমেটিক্যালি ভিন্ন অ্যাড দিয়ে আবার চেষ্টা করে:

- `adsRetryCount` সংখ্যক বার রিট্রাই (ডিফল্ট: 3)
- প্রতিটি রিট্রাইতে নতুন র‍্যান্ডম index (ইতিমধ্যে চেষ্টা করা বাদ)
- সব রিট্রাই ব্যর্থ হলে silent fail (broken UI নেই)

### ১১. ডার্ক/লাইট মোড ডিটেকশন

পেজের থিম অটো-ডিটেক্ট করে অ্যাড অ্যাডাপ্ট করে:

**ডিটেকশন পদ্ধতি (প্রায়োরিটি অনুসারে):**
1. Parent page `<html>` / `<body>` class (`dark`, `dark-mode`, `theme-dark`, etc.)
2. Data attributes (`data-theme="dark"`, `data-color-mode="dark"`)
3. OS preference `prefers-color-scheme: dark`

**রিয়েল-টাইম আপডেট:**
- OS preference পরিবর্তন শোনে (`matchMedia` listener)
- Class / data-attribute পরিবর্তন শোনে (`MutationObserver`)
- থিম পরিবর্তন হলে অ্যাড CSS তাৎক্ষণিক আপডেট

**লাইট মোডে:** ডার্ক ব্যানার → হালকা গ্র্যাডিয়েন্ট, গাঢ় টেক্সট, হালকা শ্যাডো

## v3.0 vs v4.0

| বিষয় | v3.0 | v4.0 |
|-------|------|------|
| ক্লিক/ইম্প্রেশন ট্র্যাকিং | নেই | ✅ sendBeacon + Image fallback |
| ইম্প্রেশন পিক্সেল | নেই | ✅ 1x1 অদৃশ্য img |
| অ্যাড রোটেশন | নেই (একটি অ্যাড) | ✅ অটো রোটেশন + fade ট্রানজিশন |
| সেশন ডুপ্লিকেট | নেই (র‍্যান্ডম) | ✅ sessionStorage দিয়ে এড়ায় |
| রিট্রাই লজিক | নেই (fail = hide) | ✅ ভিন্ন index দিয়ে রিট্রাই |
| ডার্ক/লাইট মোড | নেই (শুধু ডার্ক) | ✅ অটো ডিটেক্ট + রিয়েল-টাইম |
| Shadow DOM + fetch | ✅ | ✅ |
| রেসপন্সিভ (5 breakpoint) | ✅ | ✅ |
| অ্যাক্সেসিবিলিটি | ✅ | ✅ |
| Silent error handling | ✅ | ✅ |

## রেসপন্সিভ Breakpoint

| ডিভাইস | সাইজ | অ্যাডজাস্টমেন্ট |
|---------|------|-----------------|
| ছোট ফোন | < 360px | ছোট আইকন, কম padding |
| ফোন | 360-480px | মিডিয়াম সাইজ |
| ট্যাবলেট | 481-768px | বড় padding, বড় লোগো |
| ডেস্কটপ | 769-1199px | ফুল লেআউট |
| বড় ডেস্কটপ | 1200px+ | max-width: 780px |

## ডিপ্লয়

লাইভ ডিপ্লয়: **https://adscdn.pages.dev/**

```
adscdn.pages.dev/
├── ads-widget.v4.0.js     ← মূল উইজেট
├── ads-widget.v3.0.js     ← লিগ্যাসি (প্রয়োজন না হলে মুছে দিন)
└── ads/                   ← HTML ব্যানার
    ├── 1.html ~ 11.html
```

## /track এবং /impression কি? কিভাবে কাজ করে?

এগুলো **আপনার সার্ভারে থাকা ট্র্যাকিং এন্ডপয়েন্ট URL**, উইজেটের অংশ নয়।

### কিভাবে কাজ করে (ফ্লো):

```
ব্যবহারকারী অ্যাড দেখে  →  উইজেট impression রিকোয়েস্ট পাঠায়
                   →  https://your-server.com/impression?ad=3&page=...&ts=...
                   →  আপনার সার্ভার ডাটাবেসে +1 করে

ব্যবহারকারী ক্লিক করে  →  উইজেট click রিকোয়েস্ট পাঠায়
                   →  https://your-server.com/track?event=click&ad=3&page=...&ts=...
                   →  আপনার সার্ভার ডাটাবেসে +1 করে
                   →  ব্যবহারকারী adsClickUrl এ রিডাইরেক্ট হয়
```

### এই মুহূর্তে কি করবেন?

**ট্র্যাকিং ছাড়াই চালানো যায়** — এই দুটি অপশনাল। খালি রাখলে ট্র্যাকিং বন্ধ, বাকি সব ফিচার কাজ করবে:

```html
<script>
  window.adsClickUrl        = "https://your-link.com";
  window.adsRefreshInterval = 8;
  window.adsTheme           = "auto";
</script>
<script src="https://adscdn.pages.dev/ads-widget.v4.0.js" defer></script>
```

### ট্র্যাকিং চালু করতে চাইলে:

আপনার যেকোনো সার্ভারে দুটি ছোট এন্ডপয়েন্ট বানান:

| এন্ডপয়েন্ট | কাজ | পাঠানো ডাটা (Query Params) |
|------------|-----|--------------------------|
| `/track` | ক্লিক কাউন্ট | `event=click`, `ad=1-11`, `page=URL`, `ts=timestamp`, `r=random` |
| `/impression` | ভিউ কাউন্ট | `event=impression`, `ad=1-11`, `page=URL`, `ts=timestamp`, `theme=dark/light`, `r=random` |

**উদাহরণ — Cloudflare Workers দিয়ে (ফ্রি):**

```javascript
// worker.js — Cloudflare Workers
export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/track" || url.pathname === "/impression") {
      const params = Object.fromEntries(url.searchParams);
      // params.event, params.ad, params.page, params.ts
      // এখানে ডাটাবেসে সেভ করুন (KV, D1, বা বাহ্যিক API)
      console.log(params);
      return new Response("OK", { status: 200 });
    }

    return new Response("Not Found", { status: 404 });
  }
};
```

Deploy করার পর আপনার কনফিগ হবে:

```html
<script>
  window.adsTrackClickUrl       = "https://your-worker.workers.dev/track";
  window.adsTrackImpressionUrl  = "https://your-worker.workers.dev/impression";
</script>
```

> **গুরুত্বপূর্ণ:** `adsBasePath` সেট করার দরকার নেই — উইজেট অটো-ডিটেক্ট করে নিজের `src` থেকে। Cloudflare Pages এ ফাইল আপলোড করলেই কাজ হবে।