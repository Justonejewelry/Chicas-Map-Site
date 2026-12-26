/* Homepage region badges + Weekend snapshot. Counts are computed here, in the browser, from the
   live data/sales-clean.json `public` list. Nothing is hard-coded: if the feed or the area rules
   (data/areas-index.json, written at build time) can't load, the badges stay hidden.
   Weekend = the landing page rule: Fri–Sun (from today on the weekend itself), sale open on a day. */
(function () {
  var BASE = "";
  var COPY = {
    en: {
      one: "1 sale this weekend", many: " sales this weekend", none: "No sales this weekend yet",
      snapOne: "1 sale is on the map for this weekend", snapMany: " sales are on the map for this weekend",
      snapNone: "No sales are posted for this weekend yet. Chica checks listings every day.",
      snapTop: "Busiest areas", snapFail: "The live feed didn't load. Open the map to see this weekend's sales.",
      area1: " sale", areaN: " sales"
    },
    es: {
      one: "1 venta este fin de semana", many: " ventas este fin de semana", none: "Aún no hay ventas este fin de semana",
      snapOne: "1 venta en el mapa para este fin de semana", snapMany: " ventas en el mapa para este fin de semana",
      snapNone: "Todavía no hay ventas para este fin de semana. Chica revisa los listados todos los días.",
      snapTop: "Zonas con más ventas", snapFail: "El mapa en vivo no cargó. Abre el mapa para ver las ventas de este fin de semana.",
      area1: " venta", areaN: " ventas"
    }
  };
  function lang() { return String(document.documentElement.lang || "").toLowerCase().indexOf("es") === 0 ? "es" : "en"; }
  function t(k) { return (COPY[lang()] || COPY.en)[k]; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayCT() {
    if (window.ChicaDates) return window.ChicaDates.ctToday();
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date()); } catch (e) {
      var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }
  function addDays(iso, n) {
    var p = iso.split("-").map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }
  // Same window as scripts/landing_pages.mjs weekendWindow(): Fri, Sat, Sun, minus days already past.
  function weekendDays(today) {
    var p = today.split("-").map(Number), dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
    var fri = dow === 0 ? addDays(today, -2) : dow === 6 ? addDays(today, -1) : addDays(today, (5 - dow + 7) % 7);
    return [fri, addDays(fri, 1), addDays(fri, 2)].filter(function (d) { return d >= today; });
  }
  function startOf(s) { return String(s.date_start || s.date_from || "").slice(0, 10); }
  function endOf(s) { return String(s.date_end || s.end_date || s.date_to || startOf(s)).slice(0, 10); }
  function openOn(s, day) { var a = startOf(s), b = endOf(s); return /^\d{4}-\d{2}-\d{2}$/.test(a) && a <= day && day <= (b || a); }
  function saleId(s) {
    var lat = Number(s.lat != null ? s.lat : s.latitude), lon = Number(s.lon != null ? s.lon : s.lng != null ? s.lng : s.longitude);
    return s.external_id || s.id || s.sale_id || (lat.toFixed(5) + "," + lon.toFixed(5) + "|" + (s.title || s.address || ""));
  }
  function zipOf(s, zcta) {
    var z = String(s.zip || "").match(/\b7\d{4}\b/) || String(s.address || "").match(/\b7\d{4}\b/);
    if (z) return z[0];
    var key = Number(s.lat).toFixed(5) + "," + Number(s.lon != null ? s.lon : s.lng).toFixed(5);
    return (zcta && zcta[key]) || "";
  }
  function cityRe(c) { return new RegExp(",\\s*" + c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*(?:,\\s*|\\s+)(?:TX|Texas|7\\d{4})\\b", "i"); }
  function areaOf(s, areas, zcta) {
    var zip = zipOf(s, zcta), addr = String(s.address || "");
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i];
      if ((a.zips || []).indexOf(zip) !== -1) return a;
      for (var j = 0; j < (a.cities || []).length; j++) if (cityRe(a.cities[j]).test(addr)) return a;
    }
    return null;
  }
  function getJson(url, optional) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) { if (optional) return null; throw new Error(url + " " + r.status); }
      return r.json();
    }).catch(function (e) { if (optional) return null; throw e; });
  }
  function weekendSales(feed, today) {
    var days = weekendDays(today), seen = {}, out = [];
    (feed && Array.isArray(feed.public) ? feed.public : []).forEach(function (s) {
      if (!isFinite(Number(s.lat)) || !isFinite(Number(s.lon != null ? s.lon : s.lng))) return;
      var id = saleId(s); if (seen[id]) return; seen[id] = 1;
      if (window.ChicaDates ? window.ChicaDates.isEnded(s) : (/^\d{4}-\d{2}-\d{2}$/.test(endOf(s)) && endOf(s) < today)) return;
      if (days.some(function (d) { return openOn(s, d); })) out.push(s);
    });
    return { days: days, sales: out };
  }
  function slugFromHref(href) { var m = String(href || "").match(/\/garage-sales\/([a-z0-9-]+)\/?$/); return m ? m[1] : ""; }

  function paint(feed, index, zcta) {
    var today = todayCT();
    var wk = weekendSales(feed, today);
    var areas = (index && index.areas) || [];
    var root = document.getElementById("chica-hoods");
    var regionOfArea = {}, nameOfArea = {};
    if (root) root.querySelectorAll(".hood-region").forEach(function (sec) {
      var rid = sec.getAttribute("data-region");
      sec.querySelectorAll("a[href]").forEach(function (a) {
        var slug = slugFromHref(a.getAttribute("href")); if (!slug) return;
        regionOfArea[slug] = rid;
        if (!nameOfArea[slug]) nameOfArea[slug] = (a.firstChild && a.firstChild.nodeType === 3 ? a.firstChild.nodeValue : a.textContent).trim();
      });
    });
    var byRegion = {}, byArea = {};
    if (areas.length) wk.sales.forEach(function (s) {
      var a = areaOf(s, areas, zcta); if (!a) return;
      byArea[a.slug] = (byArea[a.slug] || 0) + 1;
      var rid = regionOfArea[a.slug] || (a.parent && regionOfArea[a.parent]);
      if (rid) byRegion[rid] = (byRegion[rid] || 0) + 1;
    });
    if (root && areas.length) {
      root.querySelectorAll("[data-region-count]").forEach(function (el) {
        var n = byRegion[el.getAttribute("data-region-count")] || 0;
        el.textContent = n === 1 ? t("one") : n ? n + t("many") : t("none");
        el.classList.toggle("is-zero", !n);
        el.hidden = false;
      });
      // Per-area counts (only where there are sales) go inside each region's area links.
      root.querySelectorAll(".hood-region li a[href]").forEach(function (a) {
        var slug = slugFromHref(a.getAttribute("href")), n = byArea[slug] || 0;
        var el = a.querySelector(".hr-n");
        if (!n) { if (el) el.remove(); return; }
        if (!el) { el = document.createElement("span"); el.className = "hr-n"; a.appendChild(el); }
        el.textContent = String(n);
        el.setAttribute("aria-label", n + (n === 1 ? t("area1") : t("areaN")));
      });
      root.setAttribute("data-badges", "live");
    }
    // Weekend snapshot (item 5): total + busiest areas, all from the same computation.
    var snap = document.getElementById("home-weekend-snap");
    if (snap) {
      var count = document.getElementById("hws-count"), top = document.getElementById("hws-top");
      var n = wk.sales.length;
      var activeTotal = window.ChicaDates ? window.ChicaDates.activeSales(feed).length : n;
      count.textContent = n && window.ChicaDates
        ? window.ChicaDates.scopeLabel(n, activeTotal, lang() === "es" ? "este fin de semana" : "this weekend", lang() === "es")
        : n === 1 ? t("snapOne") : n ? n + t("snapMany") : t("snapNone");
      snap.setAttribute("data-active-total", String(activeTotal));
      var ranked = Object.keys(byArea).filter(function (k) { return nameOfArea[k]; })
        .sort(function (a, b) { return byArea[b] - byArea[a] || nameOfArea[a].localeCompare(nameOfArea[b]); }).slice(0, 3);
      if (ranked.length && top) {
        top.setAttribute("aria-label", t("snapTop"));
        top.innerHTML = "";
        ranked.forEach(function (slug) {
          var li = document.createElement("li"), a = document.createElement("a");
          a.href = BASE + (lang() === "es" ? "/es" : "") + "/garage-sales/" + slug + "/";
          a.textContent = nameOfArea[slug];
          var b = document.createElement("b"); b.textContent = byArea[slug] + (byArea[slug] === 1 ? t("area1") : t("areaN"));
          li.appendChild(a); li.appendChild(b); top.appendChild(li);
        });
        top.hidden = false;
      }
      snap.setAttribute("data-state", "ready");
      snap.setAttribute("data-weekend-count", String(n));
      snap.setAttribute("data-weekend-days", wk.days.join(","));
    }
    window.__chicaWeekendCounts = { total: wk.sales.length, days: wk.days, regions: byRegion, areas: byArea };
  }
  function fail() {
    var snap = document.getElementById("home-weekend-snap");
    if (snap) { var c = document.getElementById("hws-count"); if (c) c.textContent = t("snapFail"); snap.setAttribute("data-state", "error"); }
  }
  function boot() {
    if (!document.getElementById("chica-hoods") && !document.getElementById("home-weekend-snap")) return;
    Promise.all([
      getJson(BASE + "/data/sales-clean.json?v=" + Date.now(), false),
      getJson(BASE + "/data/areas-index.json", true),
      getJson(BASE + "/data/zcta-cache.json", true)
    ]).then(function (r) { paint(r[0], r[1], r[2]); }).catch(fail);
  }
  window.__chicaWeekendDays = weekendDays;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
