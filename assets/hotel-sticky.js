/* Hotel detail UX enhancement: sticky in-page jump bar to #reserve-cta & OTA choice hint (zero external links) */
(function (w, d) {
  "use strict";

  function initHotelUx() {
    var ctaBox = d.querySelector("section.cta-box");
    if (!ctaBox) return;
    if (!ctaBox.id) ctaBox.id = "reserve-cta";

    // Add 1-line OTA selection hint right above .cta-buttons (non-destructive; keeps all existing links untouched)
    var ctaBoxes = d.querySelectorAll("section.cta-box");
    for (var i = 0; i < ctaBoxes.length; i += 1) {
      var box = ctaBoxes[i];
      var btns = box.querySelector(".cta-buttons");
      if (btns && !box.querySelector(".cta-choice-hint")) {
        var hint = d.createElement("p");
        hint.className = "cta-choice-hint";
        hint.textContent = "迷ったら：ポイント還元は楽天トラベル・家族クーポンはじゃらん・新幹線や交通セットはJTBが比較しやすいです。";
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
    link.textContent = "この宿の空室・料金プランを見る ↓";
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
