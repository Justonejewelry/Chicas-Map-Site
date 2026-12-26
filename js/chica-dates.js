/* Shared America/Chicago date helpers + THE active-sale predicate (docs/sales-quality.md).
   Active = sales-clean.json `public`, deduped, not ended in CT. Date-only sales end at
   end of date_end CT; with posted hours, a sale ends at its closing time on date_end. */
(function (root) {
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ctToday(now) {
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(now || new Date());
      var values = {};
      for (var i = 0; i < parts.length; i++) values[parts[i].type] = parts[i].value;
      return values.year + "-" + values.month + "-" + values.day;
    } catch (e) { var d = now || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  }
  function addDays(iso, n) {
    var p = iso.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  function dow(iso) { var p = iso.split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); }
  /* Upcoming or current Fri–Sun. Mon–Thu: the coming Fri–Sun. Fri/Sat/Sun: this weekend's Fri–Sun. */
  function weekendRange(today) {
    var d = dow(today);
    var toFri = d === 5 ? 0 : d === 6 ? -1 : d === 0 ? -2 : 5 - d;
    var fri = addDays(today, toFri);
    return [fri, addDays(fri, 2)];
  }
  function range(name, today) {
    today = today || ctToday();
    if (name === "today") return [today, today];
    if (name === "tomorrow") { var t = addDays(today, 1); return [t, t]; }
    if (name === "weekend") return weekendRange(today);
    return ["", ""];
  }
  /* Date status is based on San Antonio's calendar day, never the visitor's device timezone. */
  function status(sale, today) {
    today = today || ctToday();
    var start = String(sale.date_start || sale.date_from || "").slice(0, 10);
    var end = String(sale.date_end || sale.date_to || sale.end_date || start).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return "";
    if (end && end < today) return "expired";
    if (start > today) return "upcoming";
    if (end === today && start < today) return "ends_today";
    return "today";
  }
  /* A sale matches when its start..end overlaps the range. Undated sales are kept. */
  function overlaps(sale, from, to) {
    var s = String(sale.date_start || sale.date_from || "").slice(0, 10);
    var e = String(sale.date_end || sale.date_to || sale.end_date || s).slice(0, 10);
    if (!s) return true;
    return s <= to && (e || s) >= from;
  }

  function ctNow(now) {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now || new Date());
      var o = {}; for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      return { ymd: o.year + "-" + o.month + "-" + o.day, mins: (Number(o.hour) % 24) * 60 + Number(o.minute) };
    } catch (e) { var d = now || new Date(); return { ymd: ctToday(d), mins: d.getHours() * 60 + d.getMinutes() }; }
  }
  function parseEndMins(hours) {
    var s = String(hours || "").trim(); if (!s) return null;
    var re = /(\d{1,2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/gi, last = null, m;
    while ((m = re.exec(s))) last = m;
    if (!last) return null;
    var h = Number(last[1]), min = Number(last[2] || 0), ap = (last[3] || "").toLowerCase().replace(/\./g, "");
    if (!isFinite(h) || h < 0 || h > 23 || min < 0 || min > 59) return null;
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (!ap && h >= 1 && h <= 7) h += 12; /* bare close hour 1-7 = PM */
    return h * 60 + min;
  }
  function endOf(sale) { return String((sale && (sale.date_end || sale.end_date || sale.date_to || sale.date_start || sale.date_from)) || "").slice(0, 10); }
  function isEnded(sale, now) {
    var end = endOf(sale);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return false; /* undated: pipeline excludes; never guess */
    now = now || ctNow();
    if (end < now.ymd) return true;
    if (end === now.ymd) { var c = parseEndMins(sale && sale.hours); if (c != null && now.mins >= c) return true; }
    return false;
  }
  /* Jay's standing rule (2026-12-19): ALL map pins off 18:00-05:59 America/Chicago,
     back on at 06:00, so nobody is sent to a seller's house late at night. This gates
     pin RENDERING only; it never changes the feed, counts, lists, or sale pages. */
  var PINS_OFF_FROM = 18 * 60, PINS_ON_FROM = 6 * 60;
  function pinsOff(now) {
    now = now || ctNow();
    var mins = (now && typeof now.mins === "number") ? now.mins : ctNow().mins;
    return mins >= PINS_OFF_FROM || mins < PINS_ON_FROM;
  }
  function isCountableSale(sale) { var t = String((sale && (sale.type || sale.kind)) || "").toLowerCase(); return t !== "pet" && t !== "permit"; }
  function saleKey(sale) {
    var lat = Number(sale && (sale.lat != null ? sale.lat : sale.latitude)), lon = Number(sale && (sale.lon != null ? sale.lon : sale.lng != null ? sale.lng : sale.longitude));
    return (sale && (sale.external_id || sale.id || sale.sale_id)) || (isFinite(lat) && isFinite(lon) ? lat.toFixed(5) + "," + lon.toFixed(5) + "|" + (sale.title || sale.address || "") : String((sale && (sale.title || sale.address)) || ""));
  }
  /* Canonical active set from a feed object (or a raw public array). */
  function activeSales(feed, now) {
    var list = Array.isArray(feed) ? feed : (feed && Array.isArray(feed.public) ? feed.public : []);
    now = now || ctNow(); var seen = {}, out = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i]; if (!s || !isCountableSale(s) || isEnded(s, now)) continue;
      var k = saleKey(s); if (seen[k]) continue; seen[k] = 1; out.push(s);
    }
    return out;
  }
  function scopeLabel(shown, total, scope, es) {
    if (scope) return es ? "Mostrando " + shown + " ventas activas en " + scope + " (" + total + " en total en San Antonio)"
                          : "Showing " + shown + " active sales in " + scope + " (" + total + " total across San Antonio)";
    return es ? shown + " ventas activas en San Antonio" : shown + " active sales across San Antonio";
  }
  var api = { ctNow: ctNow, parseEndMins: parseEndMins, endOf: endOf, isEnded: isEnded, pinsOff: pinsOff, isCountableSale: isCountableSale, saleKey: saleKey, activeSales: activeSales, scopeLabel: scopeLabel, ctToday: ctToday, addDays: addDays, weekendRange: weekendRange, range: range, status: status, overlaps: overlaps };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.ChicaDates = api;
})(typeof window !== "undefined" ? window : globalThis);
