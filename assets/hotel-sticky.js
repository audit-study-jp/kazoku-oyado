/* Hotel detail UX: sticky in-page jump bar (#30/#39) and bot-filtered local click telemetry (zero external requests, zero href modifications) */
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
    } catch (e) {}
  }

  function tagAndBindOtaButtons(slug) {
    var anchors = d.querySelectorAll(".cta-buttons a, .tbl-cta-stack a, .booking-quick-links a");
    for (var i = 0; i < anchors.length; i += 1) {
      var a = anchors[i];
      var ota = detectOta(a);
      if (!a.getAttribute("data-ota")) a.setAttribute("data-ota", ota);
      if (!a.getAttribute("data-hotel-slug")) a.setAttribute("data-hotel-slug", slug);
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
    if (!ctaBox.id) ctaBox.id = "booking-cta";

    if (d.querySelector(".hotel-sticky-jump")) return;
    d.body.classList.add("has-hotel-sticky");

    var bar = d.createElement("div");
    bar.className = "hotel-sticky-jump";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "予約先比較へのショートカット");

    var link = d.createElement("a");
    link.href = "#" + ctaBox.id;
    link.className = "hotel-sticky-jump-btn";
    link.textContent = "予約先を比べる";
    bar.appendChild(link);
    d.body.appendChild(bar);

    if (typeof IntersectionObserver === "function") {
      var io = new IntersectionObserver(function (entries) {
        var anyVis = entries.some(function (en) { return en.isIntersecting; });
        bar.classList.toggle("is-hidden", anyVis);
      }, { threshold: 0.1 });
      io.observe(ctaBox);
    }
  }

  if (d.readyState === "loading") {
    d.addEventListener("DOMContentLoaded", initHotelUx);
  } else {
    initHotelUx();
  }
})(window, document);
