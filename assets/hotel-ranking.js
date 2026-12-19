/* かぞくお宿・サウなお宿 共通4段階表示順モジュール (assets/hotel-ranking.js)
 * 姉妹サイト（saunaoyado.com / 7d198df6）と同一の判定・段順ルールを1か所で管理。
 *
 * Tier 1: 公式写真あり (photoCount > 0) かつ 予約アフィリンクあり (hasAff === true)
 * Tier 2: 公式写真あり (photoCount > 0) のみ
 * Tier 3: 予約アフィリンクあり (hasAff === true) のみ
 * Tier 4: その他
 * Tier 5: 休館・休業中（予約停止中）
 *
 * 同段内: specScore 降順 -> photoCount 降順 -> 元の登録順（安定ソート）
 */
(function (w) {
  "use strict";

  function readProps(item) {
    if (!item) return { pc: 0, aff: false, ss: 0, closed: false, idx: 0 };
    if (item.dataset) {
      return {
        pc: parseInt(item.dataset.officialPhotos || "0", 10) || 0,
        aff: item.dataset.hasAff === "1",
        ss: parseInt(item.dataset.specScore || "0", 10) || 0,
        closed: item.dataset.closed === "1",
        idx: typeof item._origIdx === "number" ? item._origIdx : 0,
      };
    }
    return {
      pc: Number(item.pc || item.photoCount || 0) || 0,
      aff: Boolean(item.aff || item.hasAff),
      ss: Number(item.ss || item.specScore || 0) || 0,
      closed: Boolean(item.closed),
      idx: Number(item.idx || 0) || 0,
    };
  }

  function getTier(item) {
    var p = readProps(item);
    if (p.closed) return 5;
    if (p.pc > 0 && p.aff) return 1;
    if (p.pc > 0) return 2;
    if (p.aff) return 3;
    return 4;
  }

  function compareDefault(a, b) {
    var pa = readProps(a);
    var pb = readProps(b);
    var ta = getTier(a);
    var tb = getTier(b);
    if (ta !== tb) return ta - tb;
    if (pb.ss !== pa.ss) return pb.ss - pa.ss;
    if (pb.pc !== pa.pc) return pb.pc - pa.pc;
    return pa.idx - pb.idx;
  }

  var api = {
    getTier: getTier,
    compareDefault: compareDefault,
  };
  w.KAZOKU_HOTEL_RANKING = api;
  w.OYADO_HOTEL_RANKING = api;
})(window);
