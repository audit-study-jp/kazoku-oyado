/* かぞくお宿 6軸クライアント即時絞り込み + 初期20件軽量化ページネーション (search.js) */
(function () {
  "use strict";

  function initSearchPage() {
    var form = document.getElementById("kazoku-search-form");
    var list = document.getElementById("kazoku-results");
    if (!form || !list) return;

    var cards = Array.prototype.slice.call(list.querySelectorAll("[data-fac-item]"));
    var elArea = document.getElementById("f-area");
    var elHub = document.getElementById("f-hub");
    var elDining = document.getElementById("f-dining");
    var elBath = document.getElementById("f-bath");
    var elBudget = document.getElementById("f-budget");
    var elQuery = document.getElementById("f-q");
    var elBaby = document.getElementById("f-baby");
    var elThreeGen = document.getElementById("f-threegen");
    var elWelcomeBaby = document.getElementById("f-welcomebaby");
    var elReset = document.getElementById("f-reset");
    var countEl = document.getElementById("f-count");
    var emptyEl = document.getElementById("f-empty");

    var PAGE_SIZE = 20;
    var visibleLimit = PAGE_SIZE;
    var lastMatched = [];

    // Create load-more container right after #kazoku-results
    var loadMoreWrap = document.getElementById("kazoku-load-more-wrap");
    if (!loadMoreWrap) {
      loadMoreWrap = document.createElement("div");
      loadMoreWrap.id = "kazoku-load-more-wrap";
      loadMoreWrap.className = "kazoku-load-more-wrap";
      loadMoreWrap.hidden = true;
      var meta = document.createElement("p");
      meta.id = "kazoku-load-more-meta";
      meta.className = "kazoku-load-more-meta";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "kazoku-load-more-btn";
      btn.className = "kazoku-load-more-btn";
      loadMoreWrap.appendChild(meta);
      loadMoreWrap.appendChild(btn);
      if (list.parentNode) {
        list.parentNode.insertBefore(loadMoreWrap, list.nextSibling);
      }
      btn.addEventListener("click", function () {
        visibleLimit += PAGE_SIZE;
        renderVisibleSlice();
      });
    }

    var loadMoreMeta = document.getElementById("kazoku-load-more-meta");
    var loadMoreBtn = document.getElementById("kazoku-load-more-btn");

    // URLクエリ反映
    var params = new URLSearchParams(window.location.search);
    if (params.get("area") && elArea) elArea.value = params.get("area");
    if (params.get("hub") && elHub) elHub.value = params.get("hub");
    if (params.get("dining") && elDining) elDining.value = params.get("dining");
    if (params.get("bath") && elBath) elBath.value = params.get("bath");
    if (params.get("budget") && elBudget) elBudget.value = params.get("budget");
    if (params.get("q") && elQuery) elQuery.value = params.get("q");
    if (params.get("baby") === "1" && elBaby) elBaby.checked = true;
    if (params.get("threegen") === "1" && elThreeGen) elThreeGen.checked = true;
    if (params.get("wb") === "1" && elWelcomeBaby) elWelcomeBaby.checked = true;

    function renderVisibleSlice() {
      var total = lastMatched.length;
      var shownCount = 0;
      for (var i = 0; i < lastMatched.length; i += 1) {
        var shouldShow = i < visibleLimit;
        lastMatched[i].hidden = !shouldShow;
        if (shouldShow) shownCount += 1;
      }
      var remaining = Math.max(0, total - shownCount);
      if (loadMoreWrap) {
        loadMoreWrap.hidden = remaining <= 0;
      }
      if (loadMoreMeta && remaining > 0) {
        loadMoreMeta.textContent = "全" + total + "件中 " + shownCount + "件を表示中";
      }
      if (loadMoreBtn && remaining > 0) {
        var nextStep = Math.min(PAGE_SIZE, remaining);
        loadMoreBtn.textContent = "条件に合う宿をさらに" + nextStep + "件表示（残り" + remaining + "件）";
      }
    }

    function applyFilter() {
      var area = elArea ? elArea.value : "all";
      var hub = elHub ? elHub.value : "all";
      var dining = elDining ? elDining.value : "all";
      var bath = elBath ? elBath.value : "all";
      var budget = elBudget ? elBudget.value : "all";
      var q = elQuery ? elQuery.value.trim().toLowerCase() : "";
      var onlyBaby = elBaby ? elBaby.checked : false;
      var onlyThreeGen = elThreeGen ? elThreeGen.checked : false;
      var onlyWB = elWelcomeBaby ? elWelcomeBaby.checked : false;

      visibleLimit = PAGE_SIZE;
      lastMatched = [];

      cards.forEach(function (card) {
        var ok = true;
        if (area !== "all" && card.dataset.area !== area) ok = false;
        if (hub !== "all" && card.dataset.hub !== hub) ok = false;
        if (dining === "in_room" && !(card.dataset.dining === "in_room_both" || card.dataset.dining === "in_room_dinner")) ok = false;
        if (dining === "in_room_both" && card.dataset.dining !== "in_room_both") ok = false;
        if (dining === "private_room" && card.dataset.dining !== "private_room") ok = false;
        if (dining === "villa_dining" && card.dataset.dining !== "villa_dining") ok = false;
        if (dining === "buffet" && card.dataset.dining !== "buffet") ok = false;
        if (bath === "freeflow" && card.dataset.onsen !== "natural_freeflow") ok = false;
        if (bath === "adjustable" && !(card.dataset.tempadj === "yes_water_add" || card.dataset.tempadj === "yes_thermostat")) ok = false;
        if (budget !== "all") {
          var band = card.dataset.priceBand || "unknown";
          if (budget !== band) ok = false;
        }
        if (onlyBaby && card.dataset.babyFit !== "1") ok = false;
        if (onlyThreeGen && card.dataset.threeGen !== "1") ok = false;
        if (onlyWB && card.dataset.welcomeBaby !== "1") ok = false;
        if (q) {
          var hay = (card.dataset.searchText || "").toLowerCase();
          if (hay.indexOf(q) === -1) ok = false;
        }
        if (ok) {
          lastMatched.push(card);
        } else {
          card.hidden = true;
        }
      });

      renderVisibleSlice();
      if (countEl) countEl.textContent = String(lastMatched.length);
      if (emptyEl) emptyEl.hidden = lastMatched.length > 0;
    }

    form.addEventListener("input", applyFilter);
    form.addEventListener("change", applyFilter);
    if (elReset) {
      elReset.addEventListener("click", function () {
        form.reset();
        applyFilter();
      });
    }
    applyFilter();
  }

  function initQuickFilter() {
    var qf = document.getElementById("quick-filter");
    if (!qf) return;
    var raw = qf.getAttribute("data-qf");
    if (!raw) return;
    var facs = [];
    try { facs = JSON.parse(raw); } catch (e) { return; }

    var elArea = document.getElementById("qf-area");
    var elDining = document.getElementById("qf-dining");
    var elHub = document.getElementById("qf-hub");
    var elBaby = document.getElementById("qf-baby");
    var elThreeGen = document.getElementById("qf-threegen");
    var countEl = document.getElementById("qf-count");
    var goEl = document.getElementById("qf-go");

    function updateQuick() {
      var area = elArea ? elArea.value : "all";
      var dining = elDining ? elDining.value : "all";
      var hub = elHub ? elHub.value : "all";
      var baby = elBaby ? elBaby.checked : false;
      var tg = elThreeGen ? elThreeGen.checked : false;

      var matched = facs.filter(function (f) {
        if (area !== "all" && f.a !== area) return false;
        if (hub !== "all" && f.h !== hub) return false;
        if (dining === "in_room" && !(f.d === "in_room_both" || f.d === "in_room_dinner")) return false;
        if (dining === "private_room" && f.d !== "private_room") return false;
        if (baby && !f.b) return false;
        if (tg && !f.t) return false;
        return true;
      });

      if (countEl) countEl.textContent = String(matched.length);
      if (goEl) {
        var p = new URLSearchParams();
        if (area !== "all") p.set("area", area);
        if (hub !== "all") p.set("hub", hub);
        if (dining !== "all") p.set("dining", dining);
        if (baby) p.set("baby", "1");
        if (tg) p.set("threegen", "1");
        var qs = p.toString();
        goEl.setAttribute("href", qs ? ("search/?" + qs) : "search/");
      }
    }

    qf.addEventListener("change", updateQuick);
    updateQuick();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initSearchPage();
    initQuickFilter();
  });
})();
