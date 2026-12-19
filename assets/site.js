/* かぞくお宿 共通UIスクリプト (site.js)
 * - スマホ1段ヘッダードロワー (#30)
 * - お気に入り保存＆/favorites.html 横並び比較 (#32)
 * - 宿ページ写真 <dialog> 拡大表示・左右送り (#14)
 * - シェアボタン X / LINE / URLコピー (#48)
 * - /standards.html 未確認項目CSVダウンロード (#49)
 */
(function (w, d) {
  "use strict";

  var FAV_KEY = "kazokuoyado_favorites";

  function getFavs() {
    try {
      var raw = w.localStorage ? w.localStorage.getItem(FAV_KEY) : null;
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (x) { return typeof x === "string" && x; }) : [];
    } catch (e) {
      return [];
    }
  }

  function saveFavs(arr) {
    try {
      if (w.localStorage) w.localStorage.setItem(FAV_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function toggleFav(slug) {
    var favs = getFavs();
    var idx = favs.indexOf(slug);
    if (idx === -1) {
      favs.push(slug);
    } else {
      favs.splice(idx, 1);
    }
    saveFavs(favs);
    syncFavUI();
    return idx === -1;
  }

  function syncFavUI() {
    var favs = getFavs();
    var badges = d.querySelectorAll("[data-fav-count]");
    for (var i = 0; i < badges.length; i += 1) {
      badges[i].textContent = String(favs.length);
      badges[i].hidden = favs.length === 0;
    }
    var btns = d.querySelectorAll("[data-fav-slug]");
    for (var j = 0; j < btns.length; j += 1) {
      var btn = btns[j];
      var slug = btn.getAttribute("data-fav-slug");
      var active = favs.indexOf(slug) !== -1;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("is-fav", active);
      var lbl = btn.querySelector(".fav-label");
      if (lbl) {
        lbl.textContent = active ? "お気に入り済" : "お気に入り";
      }
    }
  }

  function initFavButtons() {
    d.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-fav-slug]") : null;
      if (!btn) return;
      ev.preventDefault();
      var slug = btn.getAttribute("data-fav-slug");
      if (!slug) return;
      toggleFav(slug);
      if (d.getElementById("favorites-root")) {
        renderFavoritesPage();
      }
    });
    syncFavUI();
  }

  /* ---------- モバイルヘッダードロワー (#30) ---------- */
  function initMobileNav() {
    var toggle = d.getElementById("nav-drawer-toggle");
    var drawer = d.getElementById("nav-drawer");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      drawer.hidden = !open;
      d.body.classList.toggle("is-drawer-open", open);
    }

    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") !== "true";
      setOpen(open);
    });

    var closeBtn = drawer.querySelector("[data-drawer-close]");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () { setOpen(false); toggle.focus(); });
    }

    d.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !drawer.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });

    drawer.addEventListener("click", function (ev) {
      if (ev.target === drawer) setOpen(false);
    });
  }

  /* ---------- 宿ページ公式写真 <dialog> ライトボックス (#14) ---------- */
  function initLightbox() {
    var gallery = d.querySelector(".photo-gallery");
    if (!gallery) return;
    var items = Array.prototype.slice.call(gallery.querySelectorAll(".photo-gallery__item"));
    if (!items.length) return;

    var dlg = d.createElement("dialog");
    dlg.className = "photo-lightbox";
    dlg.setAttribute("aria-label", "公式写真の拡大表示");
    dlg.innerHTML =
      '<div class="photo-lightbox__box">' +
      '  <div class="photo-lightbox__head">' +
      '    <span class="photo-lightbox__counter" id="lb-counter"></span>' +
      '    <button type="button" class="photo-lightbox__close" id="lb-close" aria-label="閉じる">閉じる ×</button>' +
      '  </div>' +
      '  <div class="photo-lightbox__stage">' +
      '    <button type="button" class="photo-lightbox__nav photo-lightbox__prev" id="lb-prev" aria-label="前の写真">‹</button>' +
      '    <img class="photo-lightbox__img" id="lb-img" src="" alt="">' +
      '    <button type="button" class="photo-lightbox__nav photo-lightbox__next" id="lb-next" aria-label="次の写真">›</button>' +
      '  </div>' +
      '  <p class="photo-lightbox__cap" id="lb-cap"></p>' +
      '</div>';
    d.body.appendChild(dlg);

    var lbImg = d.getElementById("lb-img");
    var lbCap = d.getElementById("lb-cap");
    var lbCounter = d.getElementById("lb-counter");
    var lbPrev = d.getElementById("lb-prev");
    var lbNext = d.getElementById("lb-next");
    var lbClose = d.getElementById("lb-close");
    var cur = 0;

    function show(idx) {
      cur = (idx + items.length) % items.length;
      var fig = items[cur];
      var img = fig.querySelector("img");
      var scene = fig.querySelector(".photo-gallery__scene");
      var credit = fig.querySelector(".photo-gallery__credit");
      var fullSrc = (img && (img.getAttribute("data-full-src") || img.getAttribute("src"))) || "";
      lbImg.src = fullSrc;
      lbImg.alt = img ? (img.alt || "") : "";
      var capParts = [];
      if (scene && scene.textContent) capParts.push(scene.textContent.trim());
      if (credit && credit.textContent) capParts.push(credit.textContent.trim());
      lbCap.textContent = capParts.join(" ／ ");
      lbCounter.textContent = (cur + 1) + " / " + items.length;
      lbPrev.hidden = items.length <= 1;
      lbNext.hidden = items.length <= 1;
    }

    items.forEach(function (fig, idx) {
      var trigger = fig.querySelector(".photo-gallery__trigger");
      if (!trigger) return;
      trigger.addEventListener("click", function () {
        show(idx);
        if (typeof dlg.showModal === "function") {
          dlg.showModal();
        } else {
          dlg.setAttribute("open", "open");
        }
      });
    });

    lbPrev.addEventListener("click", function () { show(cur - 1); });
    lbNext.addEventListener("click", function () { show(cur + 1); });
    lbClose.addEventListener("click", function () { dlg.close ? dlg.close() : dlg.removeAttribute("open"); });
    dlg.addEventListener("click", function (ev) {
      if (ev.target === dlg) { dlg.close ? dlg.close() : dlg.removeAttribute("open"); }
    });
    dlg.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowLeft") { ev.preventDefault(); show(cur - 1); }
      if (ev.key === "ArrowRight") { ev.preventDefault(); show(cur + 1); }
    });
  }

  /* ---------- シェアボタン (#48) ---------- */
  function initShareButtons() {
    var bars = d.querySelectorAll("[data-share-bar]");
    if (!bars.length) return;
    bars.forEach(function (bar) {
      var url = bar.getAttribute("data-share-url") || w.location.href;
      var title = bar.getAttribute("data-share-title") || d.title;
      var xBtn = bar.querySelector("[data-share-x]");
      var lineBtn = bar.querySelector("[data-share-line]");
      var copyBtn = bar.querySelector("[data-share-copy]");
      if (xBtn) {
        xBtn.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(title) + "&url=" + encodeURIComponent(url);
      }
      if (lineBtn) {
        lineBtn.href = "https://social-plugins.line.me/lineit/share?url=" + encodeURIComponent(url);
      }
      if (copyBtn) {
        copyBtn.addEventListener("click", function () {
          var done = function () {
            var orig = copyBtn.textContent;
            copyBtn.textContent = "URLをコピーしました";
            setTimeout(function () { copyBtn.textContent = orig; }, 2000);
          };
          if (w.navigator && w.navigator.clipboard && w.navigator.clipboard.writeText) {
            w.navigator.clipboard.writeText(url).then(done, function () {});
          } else {
            var ta = d.createElement("textarea");
            ta.value = url;
            d.body.appendChild(ta);
            ta.select();
            try { d.execCommand("copy"); done(); } catch (e) {}
            d.body.removeChild(ta);
          }
        });
      }
    });
  }

  /* ---------- お気に入り一覧＆2〜3軒横並び比較 (/favorites.html #32) ---------- */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var compareSelection = [];

  function renderFavoritesPage() {
    var root = d.getElementById("favorites-root");
    var cmpRoot = d.getElementById("favorites-compare");
    if (!root) return;
    var metaList = Array.isArray(w.KAZOKU_HOTELS) ? w.KAZOKU_HOTELS : [];
    var bySlug = {};
    metaList.forEach(function (h) { bySlug[h.slug] = h; });

    var favs = getFavs().filter(function (s) { return !!bySlug[s]; });
    compareSelection = compareSelection.filter(function (s) { return favs.indexOf(s) !== -1; });
    if (compareSelection.length === 0 && favs.length >= 2) {
      compareSelection = favs.slice(0, Math.min(3, favs.length));
    }

    if (!favs.length) {
      root.innerHTML =
        '<div class="safety-box">' +
        '  <p>まだお気に入りに保存された宿はありません。</p>' +
        '  <p>検索ページやエリアページ、各宿ページの「お気に入り」ボタンを押すと、ここに一覧表示され、2〜3軒を横に並べて比較できます。</p>' +
        '  <div class="hero-cta" style="margin-top:12px;margin-bottom:0;">' +
        '    <a class="btn" href="search/">条件で宿を探す</a>' +
        '    <a class="btn ghost" href="area/">全国のエリア一覧を見る</a>' +
        '  </div>' +
        '</div>';
      if (cmpRoot) cmpRoot.innerHTML = "";
      return;
    }

    var cardsHtml = favs.map(function (slug) {
      var h = bySlug[slug];
      var checked = compareSelection.indexOf(slug) !== -1 ? " checked" : "";
      return (
        '<article class="card">' +
        '  <div class="card-top">' +
        '    <span class="badge ai">' + escHtml(h.area_name) + '</span>' +
        '    <span class="badge wood">' + escHtml(h.dining) + '</span>' +
        '    <span class="badge sage">' + escHtml(h.bath) + '</span>' +
        '  </div>' +
        '  <h3><a href="hotel/' + escHtml(h.slug) + '.html">' + escHtml(h.name) + '</a></h3>' +
        '  <p class="card-loc">' + escHtml(h.prefecture) + '・' + escHtml(h.subarea) + '</p>' +
        '  <p class="card-meta-line">' + escHtml(h.room) + ' ／ ' + escHtml(h.baby) + '</p>' +
        '  <div class="card-foot">' +
        '    <label class="cmp-check"><input type="checkbox" data-cmp-slug="' + escHtml(h.slug) + '"' + checked + '> 比較する（最大3軒）</label>' +
        '    <button type="button" class="fav-btn is-fav" data-fav-slug="' + escHtml(h.slug) + '" aria-pressed="true"><span class="fav-label">解除</span></button>' +
        '  </div>' +
        '</article>'
      );
    }).join("");

    root.innerHTML =
      '<p class="meta">保存中の宿：<strong>' + favs.length + '軒</strong>（チェックを入れた2〜3軒を下の表で横に比較できます）</p>' +
      '<div class="grid">' + cardsHtml + '</div>';

    root.querySelectorAll("[data-cmp-slug]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var sl = cb.getAttribute("data-cmp-slug");
        if (cb.checked) {
          if (compareSelection.length >= 3) {
            cb.checked = false;
            return;
          }
          if (compareSelection.indexOf(sl) === -1) compareSelection.push(sl);
        } else {
          compareSelection = compareSelection.filter(function (x) { return x !== sl; });
        }
        renderCompareTable(bySlug, cmpRoot);
      });
    });

    renderCompareTable(bySlug, cmpRoot);
  }

  function renderCompareTable(bySlug, cmpRoot) {
    if (!cmpRoot) return;
    if (compareSelection.length < 2) {
      cmpRoot.innerHTML = '<p class="meta">2〜3軒にチェックを入れると、6つの条件を横並びで比較できます。</p>';
      return;
    }
    var picked = compareSelection.map(function (s) { return bySlug[s]; }).filter(Boolean);
    var rows = [
      ["食事", function (h) { return h.dining; }],
      ["お風呂", function (h) { return h.bath + "（" + h.onsen + "）"; }],
      ["部屋と定員", function (h) { return h.room; }],
      ["赤ちゃん対応", function (h) { return h.baby + (h.baby_food ? " ／ " + h.baby_food : ""); }],
      ["アクセス", function (h) { return h.access; }],
      ["料金", function (h) { return h.price; }],
    ];
    var ths = picked.map(function (h) {
      return '<th><a href="hotel/' + escHtml(h.slug) + '.html" style="color:#fffdf9;">' + escHtml(h.name) + '</a><br><span style="font-weight:500;font-size:13px;">' + escHtml(h.area_name) + '</span></th>';
    }).join("");
    var trs = rows.map(function (r) {
      var tds = picked.map(function (h) { return '<td data-label="' + escHtml(h.name) + '">' + escHtml(r[1](h)) + '</td>'; }).join("");
      return '<tr><th>' + escHtml(r[0]) + '</th>' + tds + '</tr>';
    }).join("");
    var linkTds = picked.map(function (h) {
      return '<td data-label="' + escHtml(h.name) + '"><a class="btn" href="hotel/' + escHtml(h.slug) + '.html#booking-cta">詳細・予約先を見る</a></td>';
    }).join("");

    cmpRoot.innerHTML =
      '<h2>選択した' + picked.length + '軒の横並び比較</h2>' +
      '<div class="table-wrap"><table class="compare fav-compare-table">' +
      '<thead><tr><th>比較項目</th>' + ths + '</tr></thead>' +
      '<tbody>' + trs + '<tr><th>詳細・予約</th>' + linkTds + '</tr></tbody>' +
      '</table></div>';
  }

  /* ---------- /standards.html 未確認一覧 CSV ダウンロード (#49) ---------- */
  function initUnconfirmedCsv() {
    var btn = d.getElementById("download-unconfirmed-csv");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var list = Array.isArray(w.KAZOKU_HOTELS) ? w.KAZOKU_HOTELS : [];
      if (!list.length) return;
      var header = ["slug", "宿名", "エリア", "都道府県", "未確認項目数", "未確認項目一覧", "公式サイトURL"];
      var lines = [header.join(",")];
      list.forEach(function (h) {
        var missing = [];
        if (!h.c_price) missing.push("料金目安");
        if (!h.c_onsen) missing.push("温泉区分");
        if (!h.c_temp) missing.push("湯温調整");
        if (!h.c_goods) missing.push("ベビー備品");
        if (!h.c_food) missing.push("離乳食対応");
        if (!h.c_photo) missing.push("公式写真");
        if (!missing.length) return;
        var cols = [h.slug, h.name, h.area_name, h.prefecture, String(missing.length), missing.join(" / "), h.official_url || ""];
        lines.push(cols.map(function (v) {
          return '"' + String(v).replace(/"/g, '""') + '"';
        }).join(","));
      });
      var csv = "\uFEFF" + lines.join("\r\n") + "\r\n";
      var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var a = d.createElement("a");
      a.href = url;
      a.download = "kazokuoyado-unconfirmed-list.csv";
      d.body.appendChild(a);
      a.click();
      d.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }

  d.addEventListener("DOMContentLoaded", function () {
    initMobileNav();
    initFavButtons();
    initLightbox();
    initShareButtons();
    initUnconfirmedCsv();
    if (d.getElementById("favorites-root")) {
      renderFavoritesPage();
    }
  });
})(window, document);
