/* Hotel detail UX & CRO enhancement: sticky in-page jump bar, booking microcopy, and bot-filtered local click telemetry (zero external requests, zero href modifications) */
(function (w, d) {
  "use strict";

  var BOT_UA_RE = /bot|crawler|spider|slurp|headlesschrome|lighthouse|pagespeed|ptst|bingpreview|facebookexternalhit|twitterbot|line-poker|discordbot/i;
  var STORAGE_KEY = "kazoku_human_cta_v1";

  function isLikelyBot() {
    try {
      if (w.navigator && w.navigator.webdriver) return true;
      var ua = (w.navigator && w.navigator.userAgent) ? w.navigator.userAgent : "";
      if (!ua || BOT_UA_RE.test(ua)) return true;
    } catch (e) {
      return false;
    }
    return false;
  }

  function detectOta(anchor) {
    if (!anchor) return "other";
    var cls = anchor.className || "";
    var href = anchor.getAttribute("href") || "";
    if (href.indexOf("jtb.co.jp") !== -1) return "jtb";
    if (href.indexOf("jalan.net") !== -1) return "jalan";
    if (cls.indexOf("cta-btn-agoda") !== -1 || href.indexOf("agoda.com") !== -1) return "agoda";
    if (cls.indexOf("cta-btn-rakuten") !== -1 || cls.indexOf("rakuten") !== -1 || href.indexOf("rakuten.co.jp") !== -1) return "rakuten";
    if (cls.indexOf("cta-btn-official") !== -1) return "official";
    return "other";
  }

  function getHotelSlug() {
    try {
      var p = (w.location && w.location.pathname) ? w.location.pathname : "";
      var m = p.match(/\/hotel\/([^\/?#]+?)(?:\.html)?$/);
      if (m && m[1]) return m[1];
      return p || "unknown";
    } catch (e) {
      return "unknown";
    }
  }

  function recordHumanClick(ota, slug, position) {
    if (isLikelyBot()) return;
    try {
      var raw = w.localStorage ? w.localStorage.getItem(STORAGE_KEY) : null;
      var data = raw ? JSON.parse(raw) : { total: 0, byOta: {}, byHotel: {}, lastUpdated: "" };
      if (!data || typeof data !== "object") data = { total: 0, byOta: {}, byHotel: {}, lastUpdated: "" };
      if (!data.byOta) data.byOta = {};
      if (!data.byHotel) data.byHotel = {};
      data.total = (data.total || 0) + 1;
      data.byOta[ota] = (data.byOta[ota] || 0) + 1;
      var key = slug + ":" + ota;
      data.byHotel[key] = (data.byHotel[key] || 0) + 1;
      data.lastPos = position || "unknown";
      data.lastUpdated = new Date().toISOString();
      if (w.localStorage) {
        w.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      /* Ignore storage quota or private mode errors; never block navigation */
    }
  }

  function tagAndBindOtaButtons(slug) {
    var anchors = d.querySelectorAll(".cta-buttons a, .tbl-cta-stack a");
    for (var i = 0; i < anchors.length; i += 1) {
      var a = anchors[i];
      var ota = detectOta(a);
      if (!a.getAttribute("data-ota")) {
        a.setAttribute("data-ota", ota);
      }
      if (!a.getAttribute("data-hotel-slug")) {
        a.setAttribute("data-hotel-slug", slug);
      }
      if (a.getAttribute("data-cta-bound") === "1") continue;
      a.setAttribute("data-cta-bound", "1");
      (function (el, otaName, idx) {
        el.addEventListener("click", function (ev) {
          if (!ev || ev.isTrusted !== true) return;
          recordHumanClick(otaName, slug, idx === 0 ? "top" : "lower");
        }, { passive: true });
      })(a, ota, i);
    }
  }

  function initHotelUx() {
    var slug = getHotelSlug();
    tagAndBindOtaButtons(slug);

    // Expose read-only local stats helper for diagnostics (zero network calls)
    w.__kazokuCtaStats = function () {
      try {
        var raw = w.localStorage ? w.localStorage.getItem(STORAGE_KEY) : null;
        return raw ? JSON.parse(raw) : { total: 0, byOta: {}, byHotel: {} };
      } catch (e) {
        return { total: 0, byOta: {}, byHotel: {} };
      }
    };

    var ctaBox = d.querySelector("section.cta-box:not(.cta-box-closed)");
    if (!ctaBox) return;
    if (!ctaBox.id) ctaBox.id = "reserve-cta";

    // Add 1-line booking & OTA selection microcopy right above .cta-buttons (non-destructive; keeps all existing links untouched)
    var ctaBoxes = d.querySelectorAll("section.cta-box:not(.cta-box-closed)");
    for (var i = 0; i < ctaBoxes.length; i += 1) {
      var box = ctaBoxes[i];
      var btns = box.querySelector(".cta-buttons");
      if (btns && !box.querySelector(".cta-choice-hint")) {
        var hint = d.createElement("p");
        hint.className = "cta-choice-hint";
        var strong = d.createElement("strong");
        strong.textContent = "人気日程は「キャンセル無料プラン」で先に仮押さえが安心：";
        hint.appendChild(strong);
        hint.appendChild(
          d.createTextNode("交通セット・家族プラン比較はJTB、家族クーポン併用はじゃらん、Web直前割はAgoda、ポイント派は楽天トラベルから空室・総額を確認できます。")
        );
        btns.parentNode.insertBefore(hint, btns);
      }
    }

    // Create mobile sticky in-page jump bar (page anchor only; no affiliate link)
    if (d.querySelector(".hotel-sticky-jump")) return;
    d.body.classList.add("has-hotel-sticky");

    var bar = d.createElement("div");
    bar.className = "hotel-sticky-jump";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "空室・料金プランへのショートカット");

    var link = d.createElement("a");
    link.href = "#" + ctaBox.id;
    link.className = "hotel-sticky-jump-btn";
    link.textContent = "空室・キャンセル無料プランを確認する ↓";
    bar.appendChild(link);
    d.body.appendChild(bar);

    // Hide sticky bar while a .cta-box is visible in viewport so it never overlaps OTA buttons
    if (typeof IntersectionObserver === "function") {
      var visibleSet = {};
      var io = new IntersectionObserver(function (entries) {
        for (var j = 0; j < entries.length; j += 1) {
          var idx = entries[j].target.getAttribute("data-cta-idx") || String(j);
          visibleSet[idx] = entries[j].isIntersecting;
        }
        var anyVis = false;
        for (var k in visibleSet) {
          if (visibleSet[k]) { anyVis = true; break; }
        }
        bar.classList.toggle("is-hidden", anyVis);
      }, { threshold: 0.15 });

      for (var m = 0; m < ctaBoxes.length; m += 1) {
        ctaBoxes[m].setAttribute("data-cta-idx", String(m));
        io.observe(ctaBoxes[m]);
      }
    }
  }

  if (d.readyState === "loading") {
    d.addEventListener("DOMContentLoaded", initHotelUx);
  } else {
    initHotelUx();
  }
})(window, document);
